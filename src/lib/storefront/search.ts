import {
  getPredictiveSearchItemUrl,
  getSearchResultUrl,
  type PredictiveSearchCollectionItem,
} from "@shopify/hydrogen";

import { SHOPIFY_ROUTE_TEMPLATES } from "./shopify/route-templates";

const PREDICTIVE_SEARCH_TIMEOUT_MS = 3000;

export function fetchPredictiveSuggestions(
  input: RequestInfo | URL,
  init?: RequestInit,
) {
  let deadline = AbortSignal.timeout(PREDICTIVE_SEARCH_TIMEOUT_MS);
  let signal = init?.signal
    ? AbortSignal.any([init.signal, deadline])
    : deadline;
  return fetch(input, { ...init, signal });
}

export function parsePopularKeywords(value?: string) {
  let keywords = new Map<string, string>();
  for (let entry of value?.split(/[,\r\n]+/) ?? []) {
    let keyword = entry.trim();
    let key = keyword.normalize("NFC").toLowerCase();
    if (keyword && !keywords.has(key)) keywords.set(key, keyword);
    if (keywords.size === 3) break;
  }
  return [...keywords.values()];
}

export function readSearchTerm(query: string | string[] | undefined) {
  return (Array.isArray(query) ? query[0] : query)?.trim() ?? "";
}

export function searchResourceHref(
  item:
    | PredictiveSearchCollectionItem
    | { __typename: "Page" }
    | {
        __typename: "Product";
        handle: string;
        onlineStoreUrl: string | null;
        trackingParameters: string | null;
      },
  term: string,
): string | undefined {
  if (item.__typename === "Collection") {
    return getPredictiveSearchItemUrl(item, {
      routes: SHOPIFY_ROUTE_TEMPLATES,
      term,
    });
  }
  if (
    item.__typename === "Page" ||
    !item.handle ||
    /[\s/\\?#]/.test(item.handle) ||
    item.handle === "." ||
    item.handle === ".."
  )
    return;

  return getSearchResultUrl({
    baseUrl: `/products/${encodeURIComponent(item.handle)}`,
    term,
    trackingParameters: item.trackingParameters,
  });
}
