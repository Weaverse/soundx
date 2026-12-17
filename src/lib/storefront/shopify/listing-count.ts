import "server-only";

import { gql, type ShopifyLocale } from "@shopify/hydrogen";
import type { ProductFilter } from "@shopify/hydrogen/storefront-api-types";
import { createShopifyReadClient } from "./client";
import { readShopifyEnv, SHOPIFY_READ_LOCALE } from "./env";

const COLLECTION_COUNT_PAGE = gql(`
  query CollectionCountPage(
    $handle: String!, $filters: [ProductFilter!], $after: String, $checkStock: Boolean!,
    $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      products(first: 250, filters: $filters, after: $after) {
        nodes { id availableForSale @include(if: $checkStock) }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`);

const CATALOG_COUNT_PAGE = gql(`
  query CatalogCountPage($after: String, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 250, after: $after) {
      nodes { id }
      pageInfo { hasNextPage endCursor }
    }
  }
`);

const COUNT_TTL_MS = 30_000;
const MAX_CACHED_COUNTS = 128;
const MAX_COUNT_PAGES = 40;
const MAX_COUNT_TIME_MS = 5_000;
const COMPLETED_COUNTS = new Map<string, { count: number; expires: number }>();

export function canonicalFilters(filters: ProductFilter[]) {
  let keys = filters.map((filter) =>
    JSON.stringify(filter, (_key, value) =>
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(
            Object.keys(value)
              .sort()
              .map((key) => [key, value[key]]),
          )
        : value,
    ),
  );
  return [...new Set(keys)].sort();
}

async function scanCount(
  client: ReturnType<typeof createShopifyReadClient>,
  handle: string | undefined,
  filters: ProductFilter[],
) {
  let checkStock = filters.some(({ available }) => available === false);
  let ids = new Set<string>();
  let cursors = new Set<string>();
  let after: string | undefined;
  let signal = AbortSignal.timeout(MAX_COUNT_TIME_MS);

  for (let page = 0; page < MAX_COUNT_PAGES; page++) {
    let cursor = after === undefined ? {} : { after };
    let result =
      handle === undefined
        ? await client.graphql(CATALOG_COUNT_PAGE, {
            variables: cursor,
            signal,
          })
        : await client.graphql(COLLECTION_COUNT_PAGE, {
            variables: {
              handle,
              ...(filters.length ? { filters } : {}),
              checkStock,
              ...cursor,
            },
            signal,
          });
    if (result.errors?.length || signal.aborted) return;
    let data = result.data;
    let products =
      data &&
      ("collection" in data ? data.collection?.products : data.products);
    if (!products?.nodes || typeof products.pageInfo?.hasNextPage !== "boolean")
      return;

    for (let node of products.nodes) {
      if (!node?.id) return;
      if (checkStock) {
        if (
          !("availableForSale" in node) ||
          typeof node.availableForSale !== "boolean"
        )
          return;
        if (node.availableForSale) continue;
      }
      ids.add(node.id);
    }
    if (!products.pageInfo.hasNextPage) return ids.size;
    let { endCursor } = products.pageInfo;
    if (!endCursor?.trim() || cursors.has(endCursor)) return;
    cursors.add(endCursor);
    after = endCursor;
  }
}

export async function readListingCount(
  handle?: string,
  filters: ProductFilter[] = [],
  locale: ShopifyLocale = SHOPIFY_READ_LOCALE,
) {
  try {
    let { storeDomain } = readShopifyEnv();
    let client = createShopifyReadClient(undefined, locale);
    let { country, language } = locale;
    let key = JSON.stringify([
      storeDomain,
      country,
      language,
      handle,
      canonicalFilters(filters),
    ]);
    let cached = COMPLETED_COUNTS.get(key);
    if (cached && cached.expires > Date.now()) return cached.count;
    COMPLETED_COUNTS.delete(key);

    let count = await scanCount(client, handle, filters);
    if (count === undefined) return;
    if (COMPLETED_COUNTS.size >= MAX_CACHED_COUNTS) {
      let oldest = COMPLETED_COUNTS.keys().next().value;
      if (oldest !== undefined) COMPLETED_COUNTS.delete(oldest);
    }
    COMPLETED_COUNTS.set(key, { count, expires: Date.now() + COUNT_TTL_MS });
    return count;
  } catch {
    return undefined;
  }
}
