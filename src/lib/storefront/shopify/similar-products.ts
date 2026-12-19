import "server-only";

import { gql, type ShopifyLocale } from "@shopify/hydrogen";
import { hasRecommendationBestSellerTag } from "@/lib/storefront/recommendation-badge";
import { createShopifyReadClient } from "./client";
import { formatProductCard } from "./product-card";
import { readRecommendationCards } from "./recommendation-card-query";

const SIMILAR_PRODUCT_SOURCE_QUERY = gql(`
  query SimilarProductSource(
    $handle: String!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) { id tags }
  }
`);

const SIMILAR_PRODUCTS_QUERY = gql(`
  query SimilarProducts(
    $query: String!, $first: Int!, $after: String, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    products(query: $query, sortKey: ID, first: $first, after: $after) {
      nodes { id tags }
      pageInfo { hasNextPage endCursor }
    }
  }
`);

export type SimilarProduct = ReturnType<typeof formatProductCard> & {
  bestSeller: boolean;
};

function tagKey(tag: string) {
  return tag.trim().toLowerCase();
}

export async function readSimilarProducts(
  handle: string,
  maximum: number,
  locale?: ShopifyLocale,
): Promise<SimilarProduct[]> {
  let storefront = createShopifyReadClient(undefined, locale);
  let source = await storefront.graphql(SIMILAR_PRODUCT_SOURCE_QUERY, {
    variables: { handle },
  });
  let product = source.data?.product;
  if (source.errors?.length || !product) return [];

  let tags = new Map(
    product.tags
      .filter((tag) => tag.trim())
      .map((tag) => [tagKey(tag), tag.trim()]),
  );
  if (!tags.size) return [];

  let query = Array.from(tags.values())
    .map((tag) => `tag:"${tag.replace(/[\\":()]/g, "\\$&")}"`)
    .join(" OR ");
  // Keep the union of the raw and badge-first limits in Shopify ID order.
  let selected = new Map<string, boolean>();
  let rawCount = 0;
  let taggedCount = 0;
  let seen = new Set([product.id]);
  let cursors = new Set<string>();
  let after: string | undefined;

  while (taggedCount < maximum) {
    let { data, errors } = await storefront.graphql(SIMILAR_PRODUCTS_QUERY, {
      variables: { query, first: 250, after },
    });
    if (!data || errors?.length) {
      throw new Error("Unable to load similar products from Shopify.");
    }
    for (let candidate of data.products.nodes) {
      if (
        seen.has(candidate.id) ||
        !candidate.tags.some((tag) => tags.has(tagKey(tag)))
      ) {
        continue;
      }
      seen.add(candidate.id);
      let tagged = hasRecommendationBestSellerTag(candidate.tags);
      if (rawCount < maximum || tagged) selected.set(candidate.id, tagged);
      rawCount++;
      if (tagged && ++taggedCount === maximum) break;
    }
    let { hasNextPage, endCursor } = data.products.pageInfo;
    if (taggedCount === maximum || !hasNextPage) break;
    if (!endCursor?.trim() || cursors.has(endCursor)) {
      throw new Error("Invalid similar products cursor.");
    }
    cursors.add(endCursor);
    after = endCursor;
  }
  let cards = await readRecommendationCards([...selected.keys()], locale);
  return cards.map((candidate) => ({
    ...formatProductCard(candidate, undefined, locale),
    bestSeller: selected.get(candidate.id) === true,
  }));
}
