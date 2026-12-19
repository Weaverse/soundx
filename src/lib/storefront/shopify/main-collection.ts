import "server-only";

import {
  getSortByValue,
  parseCollectionParams,
  type ShopifyLocale,
} from "@shopify/hydrogen";
import type { ProductFilter } from "@shopify/hydrogen/storefront-api-types";
import {
  allowsCollectionFilter,
  isTechnicalFilter,
  prepareCollectionFilters,
  readCollectionFilterSelection,
} from "@/lib/storefront/collection-filters";
import {
  catalogFacetSelection,
  readCatalogFacets,
  readCatalogFilterSelection,
  readCatalogMatches,
} from "./catalog-filters";
import {
  readCollectionProducts,
  readCollectionTechnicalFilterKeys,
} from "./collections";
import { readListingCount } from "./listing-count";
import { readStorefrontLocale } from "./localization";
import { formatListingProductCard } from "./product-card";
import { readAllProducts } from "./products";

export const PAGE_SIZE = 16;

const SORT_OPTIONS = [
  { value: "", label: "sortDefault" },
  { value: getSortByValue("BEST_SELLING", false), label: "sortBestSelling" },
  { value: getSortByValue("CREATED", true), label: "sortNewest" },
  { value: getSortByValue("PRICE", false), label: "sortPriceAscending" },
  { value: getSortByValue("PRICE", true), label: "sortPriceDescending" },
] as const;

function readSortValue(params: URLSearchParams) {
  let [value, ...duplicates] = params.getAll("sort_by");
  return !duplicates.length &&
    SORT_OPTIONS.some((option) => option.value === value)
    ? value
    : "";
}

function readSort(params: URLSearchParams) {
  let value = readSortValue(params);
  let { sortKey, reverse } = parseCollectionParams(
    new URLSearchParams({ sort_by: value }),
  );
  if (
    sortKey === "BEST_SELLING" ||
    sortKey === "CREATED" ||
    sortKey === "PRICE"
  ) {
    return { sortKey, reverse };
  }
}

export function listingSortOptions(pathname: string, params: URLSearchParams) {
  let selected = readSortValue(params);
  let next = new URLSearchParams(params);
  next.delete("before");
  next.delete("after");
  return SORT_OPTIONS.map(({ value, label }) => {
    if (value) next.set("sort_by", value);
    else next.delete("sort_by");
    return {
      label,
      selected: selected === value,
      href: listingHref(pathname, next),
    };
  });
}

export function listingHref(pathname: string, params: URLSearchParams) {
  return params.size ? `${pathname}?${params}` : pathname;
}

export function readAfter(params: URLSearchParams) {
  let [after, ...duplicates] = params.getAll("after");
  return !duplicates.length && after?.trim() ? after : undefined;
}

export function listingSlice(
  pathname: string,
  params: URLSearchParams,
  products: Parameters<typeof formatListingProductCard>[0][],
  pageInfo: { hasNextPage: boolean; endCursor?: string | null },
  locale?: ShopifyLocale,
) {
  let { hasNextPage, endCursor } = pageInfo;
  let nextHref: string | undefined;
  if (hasNextPage && endCursor?.trim() && endCursor !== readAfter(params)) {
    let next = new URLSearchParams(params);
    next.delete("before");
    next.set("after", endCursor);
    nextHref = listingHref(pathname, next);
  }

  return {
    products: products.map((product) =>
      formatListingProductCard(product, locale),
    ),
    nextHref,
  };
}

export async function readMainCollection(
  handle: string,
  params: URLSearchParams,
  request?: Request,
) {
  let locale = await readStorefrontLocale(params);
  let incoming = readCollectionFilterSelection(params);
  let keys = incoming.some(isTechnicalFilter)
    ? await readCollectionTechnicalFilterKeys(handle, request, locale)
    : undefined;
  let selected = keys
    ? incoming.filter((filter) => allowsCollectionFilter(filter, keys))
    : incoming;
  // Hydrogen's URL parser uses its Standard Events filter type.
  let filters = selected.length ? (selected as ProductFilter[]) : undefined;
  let collection = await readCollectionProducts(handle, PAGE_SIZE, {
    throwOnLoadFailure: true,
    includeFilterKeys: keys === undefined,
    filters,
    after: readAfter(params),
    sort: readSort(params),
    request,
    locale,
  }).catch(() => undefined);
  return { keys, selected, collection, filters, locale };
}

export async function readMainCatalog(
  params: URLSearchParams,
  { includeMetadata, request }: { includeMetadata: boolean; request?: Request },
) {
  let pathname = "/products";
  let locale = await readStorefrontLocale(params);
  let selected = readCatalogFilterSelection(params);
  let filters = selected as ProductFilter[];
  let metadata = includeMetadata
    ? readCatalogFacets(filters, request, locale).catch(() => undefined)
    : undefined;
  let sort = readSort(params);
  let after = readAfter(params);
  let matches = filters.length
    ? await readCatalogMatches(filters, request, locale)
    : undefined;
  let page =
    matches?.ids.size === 0
      ? { products: [], pageInfo: { hasNextPage: false, endCursor: null } }
      : await readAllProducts(
          PAGE_SIZE,
          after,
          request,
          sort && {
            sortKey: sort.sortKey === "CREATED" ? "CREATED_AT" : sort.sortKey,
            reverse: sort.reverse,
          },
          matches?.query,
          locale,
        );
  let { products, pageInfo } = page;
  if (
    !Array.isArray(products) ||
    products.length > PAGE_SIZE ||
    typeof pageInfo?.hasNextPage !== "boolean" ||
    (pageInfo.hasNextPage &&
      (!products.length ||
        !pageInfo.endCursor?.trim() ||
        pageInfo.endCursor === after))
  )
    throw new Error("Could not read the Shopify catalog page.");

  if (matches) {
    let total = matches.ids.size;
    let firstPageHasMore = total > PAGE_SIZE;
    let invalidPageSize = after
      ? !products.length ||
        products.length >= total ||
        (pageInfo.hasNextPage && products.length !== PAGE_SIZE)
      : products.length !== Math.min(total, PAGE_SIZE) ||
        pageInfo.hasNextPage !== firstPageHasMore;
    if (
      invalidPageSize ||
      new Set(products.map(({ id }) => id)).size !== products.length ||
      products.some(({ id }) => !matches.ids.has(id))
    )
      throw new Error(
        "Shopify catalog page did not match its filter membership.",
      );
  }

  let slice = listingSlice(pathname, params, products, pageInfo, locale);
  if (!includeMetadata) return slice;

  let facets = await metadata;
  return {
    ...slice,
    totalCount: matches?.ids.size ?? readListingCount(undefined, [], locale),
    filters: prepareCollectionFilters(
      pathname,
      params,
      catalogFacetSelection(selected, facets),
      facets?.facets ?? [],
      facets?.currencyCode,
      facets?.priceFacets,
    ),
  };
}

export function catalogFilterLinks(params: URLSearchParams) {
  return prepareCollectionFilters(
    "/products",
    params,
    readCatalogFilterSelection(params),
    [],
  );
}
