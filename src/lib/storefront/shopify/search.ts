import "server-only";

import {
  getSearchResultUrl,
  getSortByValue,
  gql,
  serializeCollectionParams,
} from "@shopify/hydrogen";
import type {
  ProductFilter,
  SearchSortKeys,
} from "@shopify/hydrogen/storefront-api-types";
import {
  parseFilterInput,
  prepareCollectionFilters,
  readCollectionFilterSelection,
} from "@/lib/storefront/collection-filters";
import {
  searchBrowseParams,
  searchForwardedParams,
} from "@/lib/storefront/search-browse-url";
import { createShopifyReadClient } from "./client";
import { SHOPIFY_READ_LOCALE } from "./env";
import { readStorefrontLocale } from "./localization";
import { listingHref, readAfter } from "./main-collection";
import { formatListingProductCard } from "./product-card";
import { CARD_PRODUCT } from "./queries";

const PAGE_SIZE = 16;
const SEARCH_PATH = "/search";
const SEARCH_COUNT_CAP = 1_000;
const SORT_OPTIONS = [
  { value: "", label: "sortRelevance" },
  { value: getSortByValue("PRICE", false), label: "sortPriceAscending" },
  { value: getSortByValue("PRICE", true), label: "sortPriceDescending" },
];

const TITLE_INDEX_QUERY = gql(`
  query SoundXSearchTitleIndex($after: String, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 250, after: $after, sortKey: ID) {
      nodes { id title }
      pageInfo { hasNextPage endCursor }
    }
  }
`);
const PRODUCT_GID = /^gid:\/\/shopify\/Product\/([1-9][0-9]*)$/;
const TITLE_SCAN_TIMEOUT_MS = 5_000;

const SEARCH_QUERY = gql(
  `query SoundXProductSearch(
    $predicate: String!, $first: Int!, $after: String, $filters: [ProductFilter!]!,
    $sortKey: SearchSortKeys!, $reverse: Boolean!,
    $unavailableProducts: SearchUnavailableProductsType!, $includeMetadata: Boolean!,
    $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    search(query: $predicate, first: $first, after: $after, types: [PRODUCT],
      productFilters: $filters, sortKey: $sortKey, reverse: $reverse,
      unavailableProducts: $unavailableProducts) {
      totalCount
      productFilters @include(if: $includeMetadata) {
        id label type values { id label count input }
      }
      nodes {
        __typename
        ... on Product { ...StorefrontCardProduct trackingParameters }
      }
      pageInfo { hasNextPage endCursor }
    }
    localization @include(if: $includeMetadata) { country { currency { isoCode } } }
  }`,
  [CARD_PRODUCT],
);

async function readMatchingProductIds(
  client: ReturnType<typeof createShopifyReadClient>,
  term: string,
) {
  let needle = term.toLowerCase();
  let matches = new Map<string, string>();
  let seenIds = new Set<string>();
  let cursors = new Set<string>();
  let after: string | undefined;
  let signal = AbortSignal.timeout(TITLE_SCAN_TIMEOUT_MS);

  while (true) {
    let { data, errors } = await client.graphql(TITLE_INDEX_QUERY, {
      variables: { after },
      signal,
    });
    let page = data?.products;
    if (
      signal.aborted ||
      errors?.length ||
      !Array.isArray(page?.nodes) ||
      page.nodes.length > 250 ||
      (after !== undefined && !page.nodes.length) ||
      typeof page.pageInfo?.hasNextPage !== "boolean"
    ) {
      throw new Error("Incomplete Shopify title index");
    }

    for (let node of page.nodes) {
      let numericId =
        typeof node?.id === "string" && PRODUCT_GID.exec(node.id)?.[1];
      if (
        !numericId ||
        typeof node.title !== "string" ||
        seenIds.has(node.id)
      ) {
        throw new Error("Invalid Shopify title index entry");
      }
      seenIds.add(node.id);
      if (node.title.toLowerCase().includes(needle))
        matches.set(node.id, numericId);
    }

    if (!page.pageInfo.hasNextPage) return matches;
    let cursor = page.pageInfo.endCursor;
    if (
      !page.nodes.length ||
      typeof cursor !== "string" ||
      !cursor.trim() ||
      cursors.has(cursor)
    ) {
      throw new Error("Invalid Shopify title index cursor");
    }
    cursors.add(cursor);
    after = cursor;
  }
}

function supportsSearchFilter(
  filter: ReturnType<typeof readCollectionFilterSelection>[number],
) {
  if (Object.keys(filter).length !== 1) return false;
  return (
    filter.available === true ||
    !!filter.price ||
    (typeof filter.productVendor === "string" &&
      !!filter.productVendor.trim()) ||
    (typeof filter.variantOption?.name === "string" &&
      filter.variantOption.name.toLowerCase() === "finish" &&
      typeof filter.variantOption.value === "string" &&
      !!filter.variantOption.value.trim())
  );
}

export async function readSearchResults(
  params: URLSearchParams,
  {
    includeMetadata = true,
    request,
  }: { includeMetadata?: boolean; request?: Request } = {},
) {
  let term = params.get("q") ?? "";
  let matchTerm = term.trim();
  if (!matchTerm) return { status: "idle" } as const;

  let [sort, ...duplicates] = params.getAll("sort_by");
  let sortIndex = duplicates.length
    ? -1
    : SORT_OPTIONS.findIndex(({ value }) => value === sort);
  let selectedSort = SORT_OPTIONS[Math.max(0, sortIndex)].value;
  let sortKey: SearchSortKeys = sortIndex > 0 ? "PRICE" : "RELEVANCE";
  let selected =
    readCollectionFilterSelection(params).filter(supportsSearchFilter);

  let preserved = searchForwardedParams(params);
  let browseParams = new URLSearchParams([["q", term], ...preserved]);
  if (selectedSort) browseParams.set("sort_by", selectedSort);
  for (let [name, value] of serializeCollectionParams({
    filters: selected,
    sortKey: undefined,
    reverse: false,
  })) {
    browseParams.append(name, value);
  }
  let after = readAfter(params);
  let inStockOnly = selected.some(({ available }) => available === true);

  let response = await (async () => {
    try {
      let locale = await readStorefrontLocale(params);
      let client = createShopifyReadClient(request, locale);
      let matches = await readMatchingProductIds(client, matchTerm);
      if (!matches.size) {
        return {
          matches,
          locale,
          data: {
            search: {
              totalCount: 0,
              nodes: [],
              productFilters: [],
              pageInfo: { hasNextPage: false, endCursor: null },
            },
            localization: undefined,
          },
        };
      }

      // Only validated Shopify IDs enter the search grammar. Shopify applies
      // filters, sorting, facets, and pagination to this title-derived set.
      let predicate = `(${[...matches.values()].map((id) => `id:${id}`).join(" OR ")})`;
      let { data, errors } = await client.graphql(SEARCH_QUERY, {
        variables: {
          predicate,
          first: PAGE_SIZE,
          after,
          filters: selected as ProductFilter[],
          sortKey,
          reverse: sortIndex === 2,
          unavailableProducts: sortKey === "PRICE" ? "SHOW" : "LAST",
          includeMetadata,
        },
      });
      if (!errors?.length) return { data, matches, locale };
    } catch {
      // Render the storefront's translated error state.
    }
  })();

  let data = response?.data;
  let candidateIds = response?.matches;
  let result = data?.search;
  let count = result?.totalCount;
  if (
    !result ||
    !candidateIds ||
    typeof count !== "number" ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count > candidateIds.size ||
    (!selected.length &&
      !after &&
      count < Math.min(candidateIds.size, SEARCH_COUNT_CAP)) ||
    !Array.isArray(result.nodes) ||
    (!after && count > 0 && !result.nodes.length) ||
    result.nodes.length > PAGE_SIZE ||
    result.nodes.length > count ||
    typeof result.pageInfo?.hasNextPage !== "boolean" ||
    (result.pageInfo.hasNextPage &&
      (!result.nodes.length ||
        typeof result.pageInfo.endCursor !== "string" ||
        !result.pageInfo.endCursor.trim() ||
        result.pageInfo.endCursor === after)) ||
    result.nodes.some(
      (item) =>
        item?.__typename !== "Product" ||
        !candidateIds.has(item.id) ||
        (inStockOnly && !item.availableForSale),
    )
  ) {
    return {
      scope: "search",
      status: "error",
      filters: prepareCollectionFilters(
        SEARCH_PATH,
        browseParams,
        selected,
        [],
      ),
      formParams: preserved,
    } as const;
  }

  let products = result.nodes.flatMap((item) => {
    if (item.__typename !== "Product") return [];
    let card = formatListingProductCard(item, response?.locale);
    card.href = getSearchResultUrl({
      baseUrl: card.href,
      term,
      trackingParameters: item.trackingParameters,
    });
    return [card];
  });
  let nextParams = new URLSearchParams(browseParams);
  let nextHref: string | undefined;
  if (result.pageInfo.hasNextPage && result.pageInfo.endCursor) {
    nextParams.set("after", result.pageInfo.endCursor);
    nextHref = listingHref(SEARCH_PATH, nextParams);
  }

  let slice = { products, nextHref };
  let facets = (result.productFilters ?? []).flatMap((facet) => {
    let values = facet.values.filter(({ input }) => {
      let filter = parseFilterInput(input);
      return filter && supportsSearchFilter(filter);
    });
    return values.length ? [{ ...facet, values }] : [];
  });
  let sortOptions = SORT_OPTIONS.map(({ value, label }) => {
    let next = new URLSearchParams(browseParams);
    if (value) next.set("sort_by", value);
    else next.delete("sort_by");
    return {
      label,
      selected: selectedSort === value,
      href: listingHref(SEARCH_PATH, next),
    };
  });

  let { language, country } = response?.locale ?? SHOPIFY_READ_LOCALE;
  return {
    scope: "search",
    status: "ready",
    scopeKey: `${language}-${country}`,
    sourceHref: listingHref(SEARCH_PATH, searchBrowseParams(params)),
    totalCount: count,
    countCapped: count >= SEARCH_COUNT_CAP,
    ...slice,
    sortOptions,
    filters: prepareCollectionFilters(
      SEARCH_PATH,
      browseParams,
      selected,
      facets,
      data?.localization?.country.currency.isoCode,
      selected.some(({ price }) => price) ? [] : facets,
    ),
    formParams: preserved,
  } as const;
}
