import "server-only";

import {
  createShopifyRouteHandler,
  getCartId,
  gql,
  type ShopifyRouteHandlerContext,
} from "@shopify/hydrogen";
import { CART_GIFT_CARDS_PATH } from "../cart-paths";
import { CART_FRAGMENT } from "./cart";

const GIFT_CARDS_QUERY = gql(
  `query SoundXGiftCards($cartId: ID!, $country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    cart(id: $cartId) { ...CartFragment }
  }`,
  [CART_FRAGMENT],
);

const GIFT_CARDS_ADD = gql(
  `mutation SoundXGiftCardsAdd($cartId: ID!, $codes: [String!]!, $country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    cartGiftCardCodesAdd(cartId: $cartId, giftCardCodes: $codes) {
      cart { ...CartFragment }
      userErrors { code }
    }
  }`,
  [CART_FRAGMENT],
);

const GIFT_CARDS_REMOVE = gql(
  `mutation SoundXGiftCardsRemove($cartId: ID!, $ids: [ID!]!, $country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    cartGiftCardCodesRemove(cartId: $cartId, appliedGiftCardIds: $ids) {
      cart { ...CartFragment }
      userErrors { code }
    }
  }`,
  [CART_FRAGMENT],
);

const IN_FLIGHT_CARTS = new Set<string>();
const RESPONSE_HEADERS = { "Cache-Control": "private, no-store" };
const FAILURES = {
  invalid_request: [400, "Invalid gift card request."],
  forbidden: [403, "Gift card requests must have the storefront origin."],
  missing_cart: [404, "Cart unavailable."],
  stale_card: [409, "Gift card is no longer on this cart."],
  busy: [409, "A gift card update is already in progress."],
  rejected: [422, "Shopify did not confirm the gift card change."],
  unavailable: [503, "Gift card updates are unavailable."],
} as const;

function failure(code: keyof typeof FAILURES) {
  let [status, message] = FAILURES[code];
  return {
    type: "error" as const,
    status,
    headers: RESPONSE_HEADERS,
    error: { code, message },
  };
}

export const CART_GIFT_CARD_HANDLERS = {
  post: createShopifyRouteHandler(
    CART_GIFT_CARDS_PATH,
    "POST",
    async ({
      request,
      storefrontClient,
    }: Pick<ShopifyRouteHandlerContext, "request" | "storefrontClient">) => {
      let url = new URL(request.url);
      let origin = request.headers.get("origin");
      let host = request.headers.get("host");
      let fetchSite = request.headers.get("sec-fetch-site");
      // Next normalizes loopback URLs. Host retains the origin the browser used.
      if (
        (fetchSite && fetchSite !== "same-origin") ||
        (origin !== url.origin &&
          !(host && origin === `${url.protocol}//${host}`))
      )
        return failure("forbidden");
      if (
        url.search ||
        request.headers
          .get("content-type")
          ?.split(";")[0]
          ?.trim()
          .toLowerCase() !== "application/json"
      )
        return failure("invalid_request");

      let cartId = getCartId(request);
      if (!cartId) return failure("missing_cart");
      let body: unknown = await request.json().catch(() => null);
      if (!body || typeof body !== "object") return failure("invalid_request");
      let operation =
        "intent" in body &&
        body.intent === "add" &&
        "code" in body &&
        typeof body.code === "string"
          ? { intent: "add" as const, value: body.code.trim() }
          : "intent" in body &&
              body.intent === "remove" &&
              "id" in body &&
              typeof body.id === "string"
            ? { intent: "remove" as const, value: body.id }
            : null;
      if (!operation?.value || Object.keys(body).length !== 2)
        return failure("invalid_request");
      if (IN_FLIGHT_CARTS.has(cartId)) return failure("busy");

      IN_FLIGHT_CARTS.add(cartId);
      try {
        // This request-scoped public client has no cache configured.
        let before = await storefrontClient.graphql(GIFT_CARDS_QUERY, {
          variables: { cartId },
        });
        if (before.errors?.length) return failure("unavailable");
        let cards = before.data?.cart?.appliedGiftCards;
        if (!cards) return failure("missing_cart");
        let previousIds = new Set(cards.map(({ id }) => id));

        if (operation.intent === "remove" && !previousIds.has(operation.value))
          return failure("stale_card");

        // Shopify matches gift card codes case-insensitively and preserves
        // existing cards when adding, including cards with the same suffix.
        let result =
          operation.intent === "add"
            ? await storefrontClient.graphql(GIFT_CARDS_ADD, {
                variables: { cartId, codes: [operation.value] },
              })
            : await storefrontClient.graphql(GIFT_CARDS_REMOVE, {
                variables: { cartId, ids: [operation.value] },
              });
        if (result.errors?.length) return failure("unavailable");
        let data = result.data;
        let payload =
          data &&
          ("cartGiftCardCodesAdd" in data
            ? data.cartGiftCardCodesAdd
            : data.cartGiftCardCodesRemove);
        let updatedCards = payload?.cart?.appliedGiftCards;
        if (!updatedCards || payload?.userErrors.length !== 0)
          return failure("rejected");

        let updatedIds = new Set(updatedCards.map(({ id }) => id));
        let retained = cards.every(
          ({ id }) =>
            (operation.intent === "remove" && id === operation.value) ||
            updatedIds.has(id),
        );
        let changed =
          operation.intent === "add"
            ? updatedCards.some(({ id }) => !previousIds.has(id))
            : !updatedIds.has(operation.value);
        if (!retained || !changed) return failure("rejected");
        return { type: "json", headers: RESPONSE_HEADERS, data: { ok: true } };
      } catch {
        // SDK errors can hold request variables or echo the submitted code.
        return failure("unavailable");
      } finally {
        IN_FLIGHT_CARTS.delete(cartId);
      }
    },
  ),
};
