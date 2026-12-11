import "server-only";

import {
  createCartServerHandlers,
  createShopifyRequestContext,
  createStorefrontClient,
  gql,
} from "@shopify/hydrogen";
import { readShopifyPublicConfig, SHOPIFY_READ_LOCALE } from "./env";

const CART_FRAGMENT = gql(`
  fragment CartFragment on Cart {
    discountApplications {
      __typename
      totalAllocatedAmount { amount currencyCode }
      ... on CartCodeDiscountApplication { code }
    }
  }
`);

export const CART_HANDLERS = createCartServerHandlers({
  fragment: CART_FRAGMENT,
});

export async function readCart(requestHeaders: Headers) {
  let requestContext = createShopifyRequestContext({
    request: { headers: requestHeaders },
    i18n: SHOPIFY_READ_LOCALE,
  });

  let storefrontClient = createStorefrontClient({
    type: "public",
    requestContext,
    config: readShopifyPublicConfig(),
  });

  let { data } = await CART_HANDLERS.get({ storefrontClient });

  if (data.errors?.length) {
    throw new Error("Unable to load the cart from Shopify.");
  }

  return data.cart;
}
