import "server-only";

import { gql } from "@shopify/hydrogen";
import { createShopifyReadClient } from "@/lib/storefront/shopify/client";
import { readStorefrontLocale } from "@/lib/storefront/shopify/localization";

const PRODUCT_ID = gql(`
  query ReviewProduct($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    product(handle: $handle) { id }
  }
`);

export async function readReviewProductId(
  handle: string,
  query: URLSearchParams,
) {
  let locale = await readStorefrontLocale(query);
  let { data, errors } = await createShopifyReadClient(
    undefined,
    locale,
  ).graphql(PRODUCT_ID, { variables: { handle } });
  if (errors?.length || !data)
    throw new Error("Unable to resolve the review product.");
  let id = data.product?.id;
  return id && /^gid:\/\/shopify\/Product\/[1-9]\d*$/.test(id) ? id : null;
}
