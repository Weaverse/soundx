import { mock } from "bun:test";
import assert from "node:assert/strict";
import {
  createShopifyRequestContext,
  createStorefrontClient,
  handleShopifyRoutes,
} from "@shopify/hydrogen";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("server-only", () => ({}));

let { CART_GIFT_CARD_HANDLERS } = await import(
  "../../src/lib/storefront/shopify/cart-gift-cards"
);

const ORIGIN = "https://soundx.example";
const CART_ID = "gid://shopify/Cart/fixture?key=session";
const CARDS = [
  {
    code: "fixture-alpha-1234",
    id: "gid://shopify/AppliedGiftCard/1",
    lastCharacters: "1234",
    amountUsed: { amount: "15.00", currencyCode: "USD" },
  },
  {
    code: "fixture-beta-1234",
    id: "gid://shopify/AppliedGiftCard/2",
    lastCharacters: "1234",
    amountUsed: { amount: "10.00", currencyCode: "USD" },
  },
];

let applied = [];
let calls = 0;
let hold;
let onRead;
let removeNoOp = false;

function cart() {
  return {
    appliedGiftCards: applied.map(({ id, lastCharacters, amountUsed }) => ({
      id,
      lastCharacters,
      amountUsed,
    })),
    discountApplications: [],
  };
}

async function post(operation, headers = {}) {
  let requestHeaders = new Headers({
    origin: ORIGIN,
    cookie: "cart=fixture%3Fkey%3Dsession",
    "content-type": "application/json",
  });
  for (let [name, value] of Object.entries(headers)) {
    if (value === null) requestHeaders.delete(name);
    else requestHeaders.set(name, value);
  }
  let request = new Request(`${ORIGIN}/api/cart/gift-cards`, {
    method: "POST",
    headers: requestHeaders,
    body: JSON.stringify(operation),
  });
  let requestContext = createShopifyRequestContext({
    request,
    i18n: { country: "US", language: "EN" },
  });
  let fixtureError;
  async function shopifyFetch(url, init) {
    calls += 1;
    let { query, variables } = JSON.parse(init.body);
    try {
      assert.equal(String(url).includes("?"), false);
      assert.equal(init.method, "POST");
      assert.equal(variables.cartId, CART_ID);
      assert.equal(variables.country, "US");
      assert.equal(variables.language, "EN");
      assert.match(query, /fragment CartFragment on Cart/);
      assert.match(
        query,
        /appliedGiftCards\s*\{\s*id\s*lastCharacters\s*amountUsed/,
      );
    } catch (error) {
      fixtureError = error;
      throw error;
    }

    if (query.includes("query SoundXGiftCards(")) {
      onRead?.();
      await hold;
      return Response.json({ data: { cart: cart() } });
    }
    if (query.includes("cartGiftCardCodesAdd(")) {
      let [code] = variables.codes;
      if (code === "fixture-transport-failure") {
        return new Response(code, { status: 502 });
      }
      if (code === "fixture-graphql-failure") {
        return Response.json({ errors: [{ message: code }] });
      }
      if (code === "fixture-user-error") {
        return Response.json({
          data: {
            cartGiftCardCodesAdd: {
              cart: cart(),
              userErrors: [{ message: code }],
            },
          },
        });
      }
      let match = CARDS.find((card) => card.code === code.toLowerCase());
      if (match && !applied.includes(match)) applied.push(match);
      return Response.json({
        data: { cartGiftCardCodesAdd: { cart: cart(), userErrors: [] } },
      });
    }
    assert.match(query, /cartGiftCardCodesRemove\(/);
    if (!removeNoOp)
      applied = applied.filter(({ id }) => !variables.ids.includes(id));
    return Response.json({
      data: { cartGiftCardCodesRemove: { cart: cart(), userErrors: [] } },
    });
  }
  let storefrontClient = createStorefrontClient({
    type: "public",
    config: { storeDomain: "fixture.myshopify.com", fetch: shopifyFetch },
    requestContext,
  });
  let response = await handleShopifyRoutes({
    request,
    requestContext,
    storefrontClient,
    handlers: [CART_GIFT_CARD_HANDLERS],
  });
  if (fixtureError) throw fixtureError;
  assert.ok(response);
  assert.match(response.headers.get("content-type"), /^application\/json/);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.has("set-cookie"), false);
  return { status: response.status, body: await response.json() };
}

let add = (code, headers) => post({ intent: "add", code }, headers);
let remove = (id) => post({ intent: "remove", id });
let [first, second] = CARDS;

assert.equal(
  (await add(first.code, { origin: "https://other.example" })).status,
  403,
);
assert.equal((await add(first.code, { origin: null })).status, 403);
assert.equal((await add(first.code, { cookie: null })).status, 404);
assert.equal(
  (await post({ intent: "add", code: first.code, cartId: CART_ID })).status,
  400,
);
assert.equal(calls, 0);

let release;
hold = new Promise((resolve) => {
  release = resolve;
});
let readStarted = new Promise((resolve) => {
  onRead = resolve;
});
let active = add(first.code);
assert.equal(await Promise.race([readStarted, active]), undefined);
assert.equal((await add(second.code)).body.error.code, "busy");
release();
assert.deepEqual(await active, { status: 200, body: { ok: true } });

for (let code of [
  first.code.toUpperCase(),
  "fixture-invalid",
  "fixture-user-error",
]) {
  assert.deepEqual(await add(code), {
    status: 422,
    body: {
      error: {
        code: "rejected",
        message: "Shopify did not confirm the gift card change.",
      },
    },
  });
}
for (let code of ["fixture-graphql-failure", "fixture-transport-failure"]) {
  assert.deepEqual(await add(code), {
    status: 503,
    body: {
      error: {
        code: "unavailable",
        message: "Gift card updates are unavailable.",
      },
    },
  });
}

assert.deepEqual(await add(second.code), { status: 200, body: { ok: true } });
assert.deepEqual(applied, [first, second]);
let beforeWrongId = calls;
assert.equal(
  (await remove("gid://shopify/AppliedGiftCard/other")).body.error.code,
  "stale_card",
);
assert.equal(calls, beforeWrongId + 1);
removeNoOp = true;
assert.equal((await remove(first.id)).body.error.code, "rejected");
removeNoOp = false;
assert.deepEqual(await remove(first.id), { status: 200, body: { ok: true } });
assert.deepEqual(applied, [second]);
assert.equal((await remove(first.id)).body.error.code, "stale_card");
assert.deepEqual(applied, [second]);

// Gift card edits start outside the Hydrogen cart store, before revalidation.
let giftCardPending = false;
let checkoutState = {
  data: { checkoutUrl: `${ORIGIN}/checkout`, totalQuantity: 1 },
  pending: { cost: false, note: false },
  revalidating: false,
};
let marketMismatch = false;
let changingMarket = false;
let marketProvider = await import(
  "../../src/components/market/market-provider"
);
mock.module("@/components/market/market-provider", () => ({
  ...marketProvider,
  useMarketChange: () => ({ pending: changingMarket }),
}));
mock.module("@/lib/storefront/shopify/cart-client", () => ({
  useCart: (select) => select(checkoutState),
  useCartUpdatesPending: () => giftCardPending || checkoutState.revalidating,
  useCartMarketMismatch: () => marketMismatch,
}));
mock.module("@weaverse/hydrogen/next", () => ({
  useTranslation: () => ({ t: (key) => key }),
}));
let { CartCheckout } = await import("../../src/app/cart/cart-checkout");

for (let drawer of [false, true]) {
  let renderCheckout = () =>
    renderToStaticMarkup(createElement(CartCheckout, { drawer }));
  assert.match(renderCheckout(), /<a[^>]*data-cart-checkout/);

  giftCardPending = true;
  assert.match(
    renderCheckout(),
    /<button[^>]*disabled[^>]*aria-busy="true"[^>]*data-cart-checkout/,
  );
  assert.doesNotMatch(renderCheckout(), /<a\b/);

  giftCardPending = false;
  checkoutState.revalidating = true;
  assert.match(renderCheckout(), /<button[^>]*disabled[^>]*data-cart-checkout/);
  assert.doesNotMatch(renderCheckout(), /<a\b/);

  checkoutState.revalidating = false;
  assert.match(renderCheckout(), /<a[^>]*data-cart-checkout/);
  marketMismatch = true;
  assert.match(renderCheckout(), /<button[^>]*disabled[^>]*data-cart-checkout/);
  assert.match(renderCheckout(), /cart.checkoutMarketMismatch/);
  marketMismatch = false;

  checkoutState.data.totalQuantity = 0;
  assert.match(renderCheckout(), /<button[^>]*disabled[^>]*data-cart-checkout/);
  assert.match(renderCheckout(), /cart.checkoutNoItems/);
  assert.doesNotMatch(renderCheckout(), /<a\b/);
  checkoutState.data.totalQuantity = 1;
  changingMarket = true;
  assert.match(
    renderCheckout(),
    /<button[^>]*disabled[^>]*aria-busy="true"[^>]*data-cart-checkout/,
  );
  changingMarket = false;
  assert.match(renderCheckout(), /<a[^>]*data-cart-checkout/);
}
