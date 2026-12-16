import "server-only";

export const SHOPIFY_READ_LOCALE = { country: "US", language: "EN" } as const;

export function readShopifyEnv(source: NodeJS.ProcessEnv = process.env) {
  let storeDomain = source.PUBLIC_STORE_DOMAIN?.trim().toLowerCase();
  let privateStorefrontToken = source.PRIVATE_STOREFRONT_API_TOKEN?.trim();

  if (
    !storeDomain ||
    !/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(storeDomain)
  ) {
    throw new Error(
      "PUBLIC_STORE_DOMAIN must be a valid myshopify.com hostname.",
    );
  }

  if (!privateStorefrontToken) {
    throw new Error("PRIVATE_STOREFRONT_API_TOKEN is required.");
  }

  return { storeDomain, privateStorefrontToken };
}

export function readShopifyPublicConfig(
  source: NodeJS.ProcessEnv = process.env,
) {
  let { storeDomain } = readShopifyEnv(source);
  return {
    storeDomain,
    publicStorefrontToken:
      source.PUBLIC_STOREFRONT_API_TOKEN?.trim() || undefined,
  };
}

export function readCustomerAccountConfig(
  source: NodeJS.ProcessEnv = process.env,
) {
  let shopId = source.SHOP_ID?.trim();
  let clientId = source.PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID?.trim();
  let sessionSecret = source.CUSTOMER_ACCOUNT_SESSION_SECRET?.trim();
  let storefrontOrigin = source.PUBLIC_STOREFRONT_ORIGIN?.trim();

  if (!shopId && !clientId && !sessionSecret && !storefrontOrigin) {
    return null;
  }

  if (!shopId || !clientId || !sessionSecret || !storefrontOrigin) {
    throw new Error("Customer Account configuration is incomplete.");
  }

  return { shopId, clientId, sessionSecret, storefrontOrigin };
}
