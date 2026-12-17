import "server-only";

import { gql, type ShopifyLocale } from "@shopify/hydrogen";
import { createShopifyReadClient } from "./client";
import { CARD_PRODUCT } from "./queries";

const RECOMMENDATION_CARD_NODES = gql(
  `query RecommendationCardNodes(
    $ids: [ID!]!, $country: CountryCode, $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    nodes(ids: $ids) {
      __typename
      ...StorefrontCardProduct
    }
  }`,
  [CARD_PRODUCT],
);

export async function readRecommendationCards(
  ids: string[],
  locale?: ShopifyLocale,
) {
  if (!ids.length) return [];
  let { data, errors } = await createShopifyReadClient(
    undefined,
    locale,
  ).graphql(RECOMMENDATION_CARD_NODES, { variables: { ids } });
  if (
    !data ||
    errors?.some(({ path }) => {
      let field = path?.at(-1);
      return field !== "quantityAvailable" && field !== "totalInventory";
    })
  ) {
    throw new Error("Unable to load recommendation cards from Shopify.");
  }

  let byId = new Map(
    data.nodes.flatMap((node) =>
      node?.__typename === "Product" ? [[node.id, node] as const] : [],
    ),
  );
  return ids.map((id) => {
    let product = byId.get(id);
    if (!product) throw new Error("Shopify recommendation product is missing.");
    return product;
  });
}
