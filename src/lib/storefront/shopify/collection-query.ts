import "server-only";

import { gql } from "@shopify/hydrogen";
import { CARD_PRODUCT } from "./queries";

export const COLLECTION_FILTER_KEYS_QUERY = gql(`
  query CollectionFilterKeys(
    $handle: String!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      filterKeys: metafield(namespace: "soundx", key: "filter_keys") { type value }
    }
  }
`);

export const COLLECTION_PRODUCTS_QUERY = gql(
  `
  query CollectionProducts(
    $handle: String!, $first: Int!, $filters: [ProductFilter!], $after: String,
    $sortKey: ProductCollectionSortKeys, $reverse: Boolean,
    $includePriceBounds: Boolean!, $priceFacetFilters: [ProductFilter!],
    $includeFilterKeys: Boolean!, $includeProductCursors: Boolean!,
    $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    localization { country { currency { isoCode } } }
    collection(handle: $handle) {
      handle
      title
      description
      seo { title description }
      image { url altText width height }
      filterKeys: metafield(namespace: "soundx", key: "filter_keys") @include(if: $includeFilterKeys) { type value }
      products(first: $first, filters: $filters, after: $after, sortKey: $sortKey, reverse: $reverse) {
        nodes {
          ...StorefrontCardProduct
          tags
        }
        edges @include(if: $includeProductCursors) { cursor node { id } }
        pageInfo { hasNextPage endCursor }
        filters { id label type values { id label count input } }
      }
    }
    priceBounds: collection(handle: $handle) @include(if: $includePriceBounds) {
      products(first: 1, filters: $priceFacetFilters) {
        filters { type values { input } }
      }
    }
  }
`,
  [CARD_PRODUCT],
);

export const ALL_PRODUCTS_QUERY = gql(
  `
  query AllProducts($first: Int!, $after: String, $sortKey: ProductSortKeys, $reverse: Boolean, $query: String, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: $first, after: $after, sortKey: $sortKey, reverse: $reverse, query: $query) {
      nodes {
        ...StorefrontCardProduct
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`,
  [CARD_PRODUCT],
);
