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
import type { MarketCartAdjustment } from "../market-selection";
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
        lines(first: 250) {
          nodes {
            id quantity
            attributes { key value }
            sellingPlanAllocation { sellingPlan { id } }
            merchandise { ... on ProductVariant { id } }
            ... on CartLine { parentRelationship { parent { id } } }
          }
        }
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

// Shopify can replace a line ID when repricing. Match the selling configuration
// as well so a replacement ID alone is not reported as lost merchandise.
function marketLineKey(line: {
  id: string;
  attributes?: readonly { key: string; value?: string | null }[];
  sellingPlanAllocation?: { sellingPlan: { id: string } } | null;
  merchandise?: { id?: string } | null;
  parentRelationship?: { parent: { id: string } } | null;
}) {
  return line.merchandise?.id
    ? JSON.stringify([
        line.merchandise.id,
        line.sellingPlanAllocation?.sellingPlan.id,
        line.parentRelationship?.parent.id,
        line.attributes?.map(({ key, value }) => [key, value]).sort() ?? [],
      ])
    : line.id;
}

export async function applyCartMarket(
  headers: Headers,
  market: ShopifyLocale & { currency: string },
  current: ShopifyLocale,
): Promise<MarketCartAdjustment[] | null> {
  let cart = await readCart(headers, current);
  if (!cart) return [];
  let { countryCode, email, phone, purchasingCompany } = cart.buyerIdentity;
  if (
    countryCode === market.country &&
    cart.cost.totalAmount.currencyCode === market.currency
  )
    return [];
  if (purchasingCompany) return null;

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
  let updated = result?.cart;
  if (
    errors?.length ||
    result?.userErrors.length ||
    updated?.buyerIdentity.countryCode !== market.country ||
    updated.cost.totalAmount.currencyCode !== market.currency
  )
    return null;

  let byId = new Map(updated.lines.nodes.map((line) => [line.id, line]));
  let byConfiguration = new Map(
    updated.lines.nodes.map((line) => [marketLineKey(line), line]),
  );
  return cart.lines.nodes.flatMap((line) => {
    let next = byId.get(line.id) ?? byConfiguration.get(marketLineKey(line));
    let quantity = next?.quantity ?? 0;
    let { merchandise } = line;
    if (quantity >= line.quantity || !merchandise) return [];
    return [
      {
        lineId: next?.id ?? line.id,
        title: merchandise.product.title,
        variant: merchandise.title === "Default Title" ? "" : merchandise.title,
        handle: merchandise.product.handle,
        quantity,
        removed: !next,
      },
    ];
  });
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
