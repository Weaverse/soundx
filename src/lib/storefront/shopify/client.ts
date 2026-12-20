import "server-only";

import {
  createShopifyRequestContext,
  createStorefrontClient,
  defineShopifyI18n,
  type ShopifyLocale,
} from "@shopify/hydrogen";

import { readShopifyEnv, SHOPIFY_READ_LOCALE } from "./env";

const STOREFRONT_I18N = defineShopifyI18n({
  defaultLocale: SHOPIFY_READ_LOCALE,
});

export function createShopifyReadClient(
  request?: Request,
  locale?: ShopifyLocale,
) {
  let config = readShopifyEnv();

  let requestContext = createShopifyRequestContext({
    request: request ?? { headers: new Headers() },
    i18n: locale
      ? defineShopifyI18n({ defaultLocale: locale })
      : STOREFRONT_I18N,
  });

  return createStorefrontClient({
    type: "private_no_buyer_context",
    requestContext,
    config,
  });
}
