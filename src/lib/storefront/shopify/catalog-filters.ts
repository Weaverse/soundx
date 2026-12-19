import "server-only";

import { gql, type ShopifyLocale } from "@shopify/hydrogen";
import type { ProductFilter } from "@shopify/hydrogen/storefront-api-types";
import {
  parseFilterInput,
  readCollectionFilterSelection,
} from "@/lib/storefront/collection-filters";
import { createShopifyReadClient } from "./client";
import { readShopifyEnv, SHOPIFY_READ_LOCALE } from "./env";
import { canonicalFilters } from "./listing-count";

const CATALOG_FACETS = gql(`
  query CatalogFacets($filters: [ProductFilter!], $includePriceBounds: Boolean!,
    $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    localization { country { currency { isoCode } } }
    search(first: 1, query: "*", types: [PRODUCT]) {
      productFilters { id label type values { id label count input } }
    }
    priceBounds: search(first: 1, query: "*", types: [PRODUCT], productFilters: $filters)
      @include(if: $includePriceBounds) {
      productFilters { type values { input } }
    }
  }
`);

const CATALOG_MATCHES = gql(`
  query CatalogMatches($filters: [ProductFilter!]!, $after: String,
    $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    search(first: 250, after: $after, query: "*", types: [PRODUCT], productFilters: $filters) {
      totalCount
      nodes { __typename ... on Product { id availableForSale } }
      pageInfo { hasNextPage endCursor }
    }
  }
`);

// A result at Shopify's cap cannot establish an exact membership set.
const SEARCH_COUNT_CAP = 1_000;
const MAX_SEARCH_PAGES = 40;
const CACHE_TTL_MS = 30_000;
const MAX_CACHE_ENTRIES = 128;
const MEMBERSHIP_CACHE = new Map<
  string,
  { value: Awaited<ReturnType<typeof scanCatalogMatches>>; expires: number }
>();
const FACET_CACHE = new Map<
  string,
  { value: Awaited<ReturnType<typeof queryCatalogFacets>>; expires: number }
>();

function catalogFilterKind(
  filter: NonNullable<ReturnType<typeof parseFilterInput>>,
) {
  if (Object.keys(filter).length !== 1) return;
  if (typeof filter.available === "boolean") return "availability";
  if (filter.price) return "price";
  if (typeof filter.productVendor === "string" && filter.productVendor.trim())
    return "vendor";
  if (
    typeof filter.variantOption?.name === "string" &&
    filter.variantOption.name.toLowerCase() === "finish" &&
    typeof filter.variantOption.value === "string" &&
    filter.variantOption.value.trim()
  )
    return "finish";
}

export function readCatalogFilterSelection(params: URLSearchParams) {
  return readCollectionFilterSelection(params)
    .filter((filter) => catalogFilterKind(filter))
    .map((filter) =>
      filter.variantOption
        ? { variantOption: { ...filter.variantOption, name: "finish" } }
        : filter,
    );
}

function normalize(filters: ProductFilter[], locale: ShopifyLocale) {
  let canonical = canonicalFilters(filters);
  let { storeDomain } = readShopifyEnv();
  let { country, language } = locale;
  return {
    key: JSON.stringify([storeDomain, country, language, canonical]),
    filters: canonical.map((filter) => JSON.parse(filter) as ProductFilter),
  };
}

async function readCached<T>(
  cache: Map<string, { value: T; expires: number }>,
  key: string,
  load: () => Promise<T>,
) {
  let cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.value;
  cache.delete(key);
  let value = await load();
  if (cache.size >= MAX_CACHE_ENTRIES) {
    let oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS });
  return value;
}

function catalogUnavailable() {
  return new Error("Could not resolve Shopify catalog filters.");
}

async function queryCatalogFacets(
  filters: ProductFilter[],
  request: Request | undefined,
  locale: ShopifyLocale,
) {
  let { data, errors } = await createShopifyReadClient(request, locale).graphql(
    CATALOG_FACETS,
    {
      variables: { filters, includePriceBounds: filters.length > 0 },
    },
  );
  if (errors?.length || !Array.isArray(data?.search.productFilters))
    throw catalogUnavailable();

  let facets = data.search.productFilters.flatMap((facet) => {
    let values = facet.values.filter(({ input }) => {
      let filter = parseFilterInput(input);
      return filter && catalogFilterKind(filter);
    });
    return values.length ? [{ ...facet, values }] : [];
  });
  return {
    facets,
    currencyCode: data.localization?.country.currency.isoCode,
    priceFacets: filters.length
      ? (data.priceBounds?.productFilters ?? [])
      : facets,
  };
}

export async function readCatalogFacets(
  filters: ProductFilter[],
  request?: Request,
  locale: ShopifyLocale = SHOPIFY_READ_LOCALE,
) {
  let normalized = normalize(
    filters.filter(({ price }) => price == null),
    locale,
  );
  return readCached(FACET_CACHE, normalized.key, () =>
    queryCatalogFacets(normalized.filters, request, locale),
  );
}

export function catalogFacetSelection(
  selected: ReturnType<typeof readCatalogFilterSelection>,
  metadata?: Awaited<ReturnType<typeof readCatalogFacets>>,
) {
  let finishName = metadata?.facets
    .flatMap(({ values }) => values)
    .map(({ input }) => parseFilterInput(input)?.variantOption?.name)
    .find((name) => name?.toLowerCase() === "finish");
  return finishName && finishName !== "finish"
    ? selected.map((filter) =>
        filter.variantOption
          ? { variantOption: { ...filter.variantOption, name: finishName } }
          : filter,
      )
    : selected;
}

async function scanCatalogMatches(
  filters: ProductFilter[],
  request: Request | undefined,
  locale: ShopifyLocale,
) {
  let client = createShopifyReadClient(request, locale);
  let signal = AbortSignal.timeout(5_000);
  let checkStock = filters.some(({ available }) => available === false);
  let ids = new Map<string, boolean>();
  let cursors = new Set<string>();
  let after: string | undefined;
  let expectedTotal: number | undefined;

  for (let page = 0; page < MAX_SEARCH_PAGES; page++) {
    let { data, errors } = await client.graphql(CATALOG_MATCHES, {
      variables: { filters, ...(after === undefined ? {} : { after }) },
      signal,
    });
    let search = data?.search;
    if (errors?.length || signal.aborted || !search) throw catalogUnavailable();
    let { totalCount, nodes, pageInfo } = search;
    if (
      !Number.isInteger(totalCount) ||
      totalCount < 0 ||
      totalCount >= SEARCH_COUNT_CAP ||
      (expectedTotal !== undefined && totalCount !== expectedTotal) ||
      !Array.isArray(nodes) ||
      nodes.length > 250 ||
      typeof pageInfo?.hasNextPage !== "boolean"
    )
      throw catalogUnavailable();
    expectedTotal = totalCount;

    let previousSize = ids.size;
    for (let node of nodes) {
      if (node?.__typename !== "Product") throw catalogUnavailable();
      let id =
        typeof node.id === "string"
          ? /^gid:\/\/shopify\/Product\/([1-9][0-9]*)$/.exec(node.id)?.[1]
          : undefined;
      if (
        !id ||
        typeof node.availableForSale !== "boolean" ||
        (ids.has(id) && ids.get(id) !== node.availableForSale)
      )
        throw catalogUnavailable();
      ids.set(id, node.availableForSale);
    }

    if (!pageInfo.hasNextPage) {
      if (ids.size !== expectedTotal) throw catalogUnavailable();
      let members = [...ids]
        .filter(([, available]) => !checkStock || !available)
        .map(([id]) => id)
        .sort();
      return {
        ids: new Set(members.map((id) => `gid://shopify/Product/${id}`)),
        // Shopify's root product query accepts flat OR clauses for IDs.
        query: members.map((id) => `id:${id}`).join(" OR "),
      };
    }
    let { endCursor } = pageInfo;
    if (
      ids.size === previousSize ||
      ids.size >= expectedTotal ||
      typeof endCursor !== "string" ||
      !endCursor.trim() ||
      cursors.has(endCursor)
    )
      throw catalogUnavailable();
    cursors.add(endCursor);
    after = endCursor;
  }
  throw catalogUnavailable();
}

export async function readCatalogMatches(
  filters: ProductFilter[],
  request?: Request,
  locale: ShopifyLocale = SHOPIFY_READ_LOCALE,
) {
  let normalized = normalize(filters, locale);
  return readCached(MEMBERSHIP_CACHE, normalized.key, () =>
    scanCatalogMatches(normalized.filters, request, locale),
  );
}
