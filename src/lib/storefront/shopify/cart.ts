import "server-only";

import {
  createCartServerHandlers,
  createShopifyRequestContext,
  createStorefrontClient,
  getCart,
  getCartId,
  gql,
  type ShopifyLocale,
} from "@shopify/hydrogen";
import { readShopifyPublicConfig, SHOPIFY_READ_LOCALE } from "./env";

export const CART_FRAGMENT = gql(`
  fragment CartFragment on Cart {
    appliedGiftCards {
      id
      lastCharacters
      amountUsed { amount currencyCode }
    }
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

// Read the cart without Hydrogen's automatic buyer-country reconciliation.
const CART_READ = gql(
  `query Cart($id: ID!, $language: LanguageCode) @inContext(language: $language) {
    cart(id: $id) {
      id
      updatedAt
      checkoutUrl
      totalQuantity
      note
      attributes { key value }
      cost {
        subtotalAmount { amount currencyCode }
        totalAmount { amount currencyCode }
        checkoutChargeAmount { amount currencyCode }
      }
      lines(first: 250) {
        nodes {
          id
          quantity
          attributes { key value }
          cost {
            totalAmount { amount currencyCode }
            subtotalAmount { amount currencyCode }
            amountPerQuantity { amount currencyCode }
            compareAtAmountPerQuantity { amount currencyCode }
          }
          merchandise {
            ... on ProductVariant {
              id title sku
              image { id url altText width height }
              product { id title handle vendor productType }
              selectedOptions { name value }
            }
          }
          sellingPlanAllocation { sellingPlan { id } }
          ... on CartLine { parentRelationship { parent { id } } }
        }
      }
      discountCodes { applicable code }
      buyerIdentity { countryCode email phone purchasingCompany { location { id } } }
      ...CartFragment
    }
  }`,
  [CART_FRAGMENT],
);

const CART_SET_COUNTRY = gql(`
  mutation SoundXCartSetCountry($id: ID!, $identity: CartBuyerIdentityInput!, $language: LanguageCode)
  @inContext(language: $language) {
    cartBuyerIdentityUpdate(cartId: $id, buyerIdentity: $identity) {
      cart {
        buyerIdentity { countryCode }
        cost { totalAmount { currencyCode } }
      }
      userErrors { code }
    }
  }
`);

function cartClient(requestHeaders: Headers, locale: ShopifyLocale) {
  return createStorefrontClient({
    type: "public",
    requestContext: createShopifyRequestContext({
      request: { headers: requestHeaders },
      i18n: locale,
    }),
    config: {
      ...readShopifyPublicConfig(),
      fetch: (...[input, init]: Parameters<typeof fetch>) =>
        fetch(input, { ...init, cache: "no-store" }),
    },
  });
}

export async function readCart(
  requestHeaders: Headers,
  locale: ShopifyLocale = SHOPIFY_READ_LOCALE,
) {
  let id = getCartId({ cookie: requestHeaders.get("cookie") ?? undefined });
  if (!id) return null;
  let { cart, errors } = await getCart(
    id,
    cartClient(requestHeaders, locale),
    CART_READ,
  );
  if (errors?.length) throw new Error("Unable to load the cart from Shopify.");
  return cart;
}

export async function applyCartMarket(
  headers: Headers,
  market: ShopifyLocale & { currency: string },
) {
  let cart = await readCart(headers, market);
  if (!cart) return true;
  let { countryCode, email, phone, purchasingCompany } = cart.buyerIdentity;
  if (
    countryCode === market.country &&
    cart.cost.totalAmount.currencyCode === market.currency
  )
    return true;
  if (purchasingCompany) return false;

  let { data, errors } = await cartClient(headers, market).graphql(
    CART_SET_COUNTRY,
    {
      variables: {
        id: cart.id,
        identity: {
          countryCode: market.country,
          ...(email && { email }),
          ...(phone && { phone }),
        },
      },
    },
  );
  let result = data?.cartBuyerIdentityUpdate;
  return (
    !errors?.length &&
    !result?.userErrors.length &&
    result?.cart?.buyerIdentity.countryCode === market.country &&
    result.cart.cost.totalAmount.currencyCode === market.currency
  );
}

export function cartCreationMarket(
  client: ReturnType<typeof cartClient>,
  country: ShopifyLocale["country"],
) {
  let graphql: typeof client.graphql = (document, ...options) => {
    let variables = options[0]?.variables;
    // Cart prices are driven by buyer identity, including on the first Add.
    if (
      typeof document === "string" &&
      /^mutation CartCreate\b/.test(document.trimStart()) &&
      variables &&
      "input" in variables &&
      typeof variables.input === "object" &&
      variables.input
    ) {
      let input = variables.input;
      let identity = "buyerIdentity" in input ? input.buyerIdentity : undefined;
      Object.assign(variables, {
        input: {
          ...input,
          buyerIdentity: {
            ...(typeof identity === "object" ? identity : {}),
            countryCode: country,
          },
        },
      });
    }
    return client.graphql(document, ...options);
  };
  return { ...client, graphql };
}
