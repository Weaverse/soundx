import { mock } from "bun:test";
import assert from "node:assert/strict";
import { WeaverseNextRootProvider } from "@weaverse/hydrogen/next";
import { NextRequest } from "next/server";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("server-only", () => ({}));

process.env.PUBLIC_STORE_DOMAIN = "soundx-test.myshopify.com";
process.env.PUBLIC_STOREFRONT_API_TOKEN = "synthetic-public-token";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "synthetic-private-token";

let { proxy } = await import("../../src/proxy");
let { POST: applyMarket } = await import("../../src/app/api/locale/route");
let buyerCountry = null;
let marketMutations = 0;
let rejectMarketChange = false;
let localizationFixtures = [
  ["US", "USD"],
  ["VN", "VND"],
];
let { MainCart } = await import("../../src/app/cart/main-cart");
let { themeSchema } = await import("../../src/lib/weaverse/theme-schema");
let { readCart } = await import("../../src/lib/storefront/shopify/cart");
let { CartProvider } = await import(
  "../../src/lib/storefront/shopify/cart-client"
);
let lineId = "gid://shopify/CartLine/1";
let merchandiseId = "gid://shopify/ProductVariant/7";
let cartId = "gid://shopify/Cart/test-cart?key=test";
let checkoutUrl = "https://soundx-test.myshopify.com/cart/c/test?key=test";
let quantity = 0;
let discountCodes = [];
let note = "";
let allocation = "10.00";
let includeAllocations = true;
let money = (amount) => ({
  amount,
  currencyCode: buyerCountry === "VN" ? "VND" : "USD",
});
let cart = () => ({
  id: cartId,
  buyerIdentity: { countryCode: buyerCountry },
  checkoutUrl,
  discountCodes,
  note,
  ...(includeAllocations
    ? {
        discountApplications: discountCodes
          .filter(({ applicable }) => applicable)
          .map(({ code }) => ({
            __typename: "CartCodeDiscountApplication",
            code: code.toLowerCase(),
            totalAllocatedAmount: money(allocation),
          })),
      }
    : {}),
  cost: {
    subtotalAmount: money("120.00"),
    totalAmount: money("110.00"),
    checkoutChargeAmount: money("110.00"),
  },
  totalQuantity: quantity,
  lines: {
    nodes: quantity
      ? [
          {
            id: lineId,
            merchandise: {
              id: merchandiseId,
              product: {
                title: "SoundX Headphones",
                handle: "soundx-headphones",
              },
              image: {
                url: "https://cdn.shopify.com/s/files/1/headphones.jpg",
                altText: "Headphones",
              },
              selectedOptions: [{ name: "Color", value: "White" }],
            },
            cost: {
              amountPerQuantity: money("40.00"),
              compareAtAmountPerQuantity: money("50.00"),
              subtotalAmount: money("120.00"),
              totalAmount: money("110.00"),
            },
            quantity,
          },
        ]
      : [],
  },
});

globalThis.fetch = async (input, init) => {
  let request = new Request(input, init);
  assert.equal(new URL(request.url).hostname, "soundx-test.myshopify.com");
  let { query, variables } = await request.json();
  if (query.includes("query StorefrontLocalization")) {
    assert.equal(
      request.headers.get("shopify-storefront-private-token"),
      "synthetic-private-token",
    );
    let language = { isoCode: "EN", endonymName: "English" };
    return Response.json({
      data: {
        localization: {
          country: { isoCode: "US", currency: { isoCode: "USD" } },
          language,
          availableCountries: localizationFixtures.map(
            ([isoCode, currency]) => ({
              isoCode,
              name: isoCode,
              currency: { isoCode: currency, symbol: "$" },
              defaultLanguage: language,
              availableLanguages: [language],
            }),
          ),
        },
      },
    });
  }
  if (query.includes("mutation SoundXCartSetCountry")) {
    assert.equal(variables.id, cartId);
    marketMutations++;
    if (rejectMarketChange) {
      return Response.json({
        data: {
          cartBuyerIdentityUpdate: {
            cart: null,
            userErrors: [{ code: "INVALID" }],
          },
        },
      });
    }
    buyerCountry = variables.identity.countryCode;
    return Response.json({
      data: { cartBuyerIdentityUpdate: { cart: cart(), userErrors: [] } },
    });
  }
  assert.equal(
    request.headers.get("x-shopify-storefront-access-token"),
    "synthetic-public-token",
  );
  assert.equal(request.headers.has("shopify-storefront-private-token"), false);
  assert.match(query, /fragment CartFragment on Cart/);
  assert.match(query, /discountApplications\s*\{/);
  assert.match(query, /totalAllocatedAmount\s*\{/);
  assert.match(query, /CartCodeDiscountApplication\s*\{/);
  if (query.includes("mutation CartCreate")) {
    assert.deepEqual(variables.input.lines, [{ merchandiseId, quantity: 2 }]);
    assert.equal(variables.input.buyerIdentity.countryCode, "US");
    buyerCountry = variables.input.buyerIdentity.countryCode;
    quantity += 2;
    return Response.json({
      data: { cartCreate: { cart: cart(), userErrors: [], warnings: [] } },
    });
  }
  if (query.includes("mutation CartLinesAdd")) {
    assert.equal(variables.cartId, cartId);
    assert.deepEqual(variables.lines, [{ merchandiseId, quantity: 1 }]);
    quantity += 1;
    return Response.json({
      data: { cartLinesAdd: { cart: cart(), userErrors: [], warnings: [] } },
    });
  }
  if (query.includes("mutation CartDiscountCodesUpdate")) {
    assert.equal(variables.cartId, cartId);
    discountCodes = variables.discountCodes.map((code) => ({
      code,
      applicable: code === "QA10",
    }));
    return Response.json({
      data: {
        cartDiscountCodesUpdate: { cart: cart(), userErrors: [], warnings: [] },
      },
    });
  }
  if (query.includes("mutation CartLinesUpdate")) {
    assert.equal(variables.cartId, cartId);
    assert.deepEqual(variables.lines, [{ id: lineId, quantity: 4 }]);
    quantity = 4;
    return Response.json({
      data: { cartLinesUpdate: { cart: cart(), userErrors: [], warnings: [] } },
    });
  }
  if (query.includes("mutation CartLinesRemove")) {
    assert.equal(variables.cartId, cartId);
    assert.deepEqual(variables.lineIds, [lineId]);
    quantity = 0;
    return Response.json({
      data: { cartLinesRemove: { cart: cart(), userErrors: [], warnings: [] } },
    });
  }
  if (query.includes("mutation CartNoteUpdate")) {
    assert.equal(variables.cartId, cartId);
    if (variables.note === "Rejected") {
      return Response.json({
        data: {
          cartNoteUpdate: {
            cart: null,
            userErrors: [{ message: "Note rejected", field: ["note"] }],
            warnings: [],
          },
        },
      });
    }

    note = variables.note;
    return Response.json({
      data: { cartNoteUpdate: { cart: cart(), userErrors: [], warnings: [] } },
    });
  }
  assert.equal(variables.id, cartId);
  return Response.json({ data: { cart: cart() } });
};

function call(init) {
  return proxy(new NextRequest("https://soundx.test/api/cart", init));
}
let fresh = await call();
assert.equal(fresh.status, 200);
assert.equal((await fresh.json()).cart, null);

let added = await call({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ lines: [{ merchandiseId, quantity: 2 }] }),
});
assert.equal(added.status, 200);
assert.match(added.headers.get("cache-control"), /no-store/);
let sessionCookie = added.headers.getSetCookie()[0];
assert.match(sessionCookie, /^cart=.*; Path=\/; SameSite=Lax/);
assert.equal((await added.json()).cart.lines.nodes[0].quantity, 2);

let headers = { cookie: sessionCookie.split(";")[0] };
let repeated = await call({
  method: "POST",
  headers: { ...headers, "content-type": "application/json" },
  body: JSON.stringify({ lines: [{ merchandiseId, quantity: 1 }] }),
});
assert.equal((await repeated.json()).cart.lines.nodes[0].quantity, 3);
let read = await call({ headers });
assert.equal(
  (await read.json()).cart.lines.nodes[0].merchandise.id,
  merchandiseId,
);
assert.equal((await (await call()).json()).cart, null);

function apply(
  country,
  href = "/cart?country=US&language=EN&utm_source=test#summary",
  extraHeaders = {},
) {
  return applyMarket(
    new Request("https://soundx.test/api/locale", {
      method: "POST",
      headers: {
        ...headers,
        origin: "https://soundx.test",
        "content-type": "application/json",
        ...extraHeaders,
      },
      body: JSON.stringify({ country, language: "EN", href }),
    }),
  );
}
let studioMarket = await apply("VN", "/cart?isDesignMode=true");
assert.equal(studioMarket.status, 200);
assert.equal(marketMutations, 0);
assert.equal(
  (await apply("VN", undefined, { origin: "https://other.test" })).status,
  403,
);
assert.equal((await apply("GB")).status, 422);
assert.equal(marketMutations, 0);
let appliedMarket = await apply("VN");
assert.equal(appliedMarket.status, 200);
assert.equal(
  (await appliedMarket.json()).href,
  "/cart?country=VN&language=EN&utm_source=test#summary",
);
assert.equal(marketMutations, 1);
let marketCart = (await (await call({ headers })).json()).cart;
assert.equal(marketCart.buyerIdentity.countryCode, "VN");
assert.equal(marketCart.cost.totalAmount.currencyCode, "VND");
assert.equal(marketCart.totalQuantity, 3);
assert.equal(marketCart.checkoutUrl, checkoutUrl);
assert.equal(
  marketMutations,
  1,
  "Reading a VN cart while browsing US must not reset it",
);
rejectMarketChange = true;
assert.equal((await apply("US")).status, 409);
rejectMarketChange = false;
assert.equal((await apply("US")).status, 200);
assert.equal(buyerCountry, "US");

async function submitDiscounts(codes) {
  let response = await call({
    method: "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify({ discountCodes: codes }),
  });
  assert.equal(response.status, 200);
  return (await response.json()).cart;
}

function renderCart(cartData, initialThemeSettings = {}) {
  return renderToStaticMarkup(
    createElement(
      WeaverseNextRootProvider,
      { themeSchema, initialThemeSettings },
      createElement(
        CartProvider,
        { initialData: { cart: cartData } },
        createElement(MainCart),
      ),
    ),
  );
}

let discounted = await submitDiscounts(["QA10", "INELIGIBLE"]);
assert.deepEqual(discounted.discountCodes, [
  { code: "QA10", applicable: true },
  { code: "INELIGIBLE", applicable: false },
]);
let discountHtml = renderCart(discounted);
assert.match(discountHtml, /QA10 · Applied/);
assert.match(discountHtml, /INELIGIBLE · Not applicable to this cart/);
assert.match(
  discountHtml,
  /href="https:\/\/soundx-test\.myshopify\.com\/cart\/c\/test\?key=test"/,
);
assert.doesNotMatch(renderCart(null), /discount-apply|data-cart-checkout/);

async function submitDiscountForm(intent, code) {
  let response = await call({
    method: "POST",
    headers: { ...headers, referer: "https://soundx.test/cart" },
    body: new URLSearchParams({ intent, discountCode: code }),
  });
  assert.ok([302, 303].includes(response.status));
  assert.equal(
    new URL(response.headers.get("location"), "https://soundx.test").pathname,
    "/cart",
  );
}

await submitDiscountForm("discount-remove", "INELIGIBLE");
let afterRemoval = (await (await call({ headers })).json()).cart;
assert.deepEqual(afterRemoval.discountCodes, [
  { code: "QA10", applicable: true },
]);
assert.equal(afterRemoval.checkoutUrl, checkoutUrl);
await submitDiscountForm("discount-apply", "INELIGIBLE");
assert.deepEqual(discountCodes, discounted.discountCodes);

assert.match(discountHtml, /Discount \(QA10\)/);
assert.match(discountHtml, /-\$10\.00/);
assert.match(discountHtml, /href="\/products\/soundx-headphones"/);
assert.match(discountHtml, /\$50\.00/);
assert.match(
  discountHtml,
  /<button value="set" type="submit" hidden="" name="intent"/,
);
assert.match(discountHtml, /data-cart-payment-marks/);
assert.match(discountHtml, /<button value="note-update" type="submit"/);
assert.match(discountHtml, /Apple Pay/);

allocation = "7.50";
let changed = await submitDiscounts(["QA10"]);
assert.equal(
  changed.discountApplications[0].totalAllocatedAmount.amount,
  "7.50",
);
assert.equal(
  (await readCart(new Headers(headers))).discountApplications[0]
    .totalAllocatedAmount.amount,
  "7.50",
);
assert.match(renderCart(changed), /-\$7\.50/);
await submitDiscountForm("discount-remove", "QA10");
let removed = await readCart(new Headers(headers));
assert.deepEqual(removed.discountApplications, []);
assert.doesNotMatch(renderCart(removed), /QA10|\$7\.50/);

includeAllocations = false;
let legacyShape = await submitDiscounts(["QA10"]);
assert.match(renderCart(legacyShape), /QA10 · Applied/);
assert.doesNotMatch(renderCart(legacyShape), /-\$/);
includeAllocations = true;

async function saveNote(value) {
  let response = await call({
    method: "POST",
    headers: { ...headers, referer: "https://soundx.test/cart" },
    body: new URLSearchParams({ intent: "note-update", note: value }),
  });
  assert.ok([302, 303].includes(response.status));
  return readCart(new Headers(headers));
}
let saved = await saveNote("Leave at reception");
assert.equal(saved.note, "Leave at reception");
assert.match(
  renderCart(saved),
  /data-cart-saved-note="true">Leave at reception/,
);
let updated = await saveNote("Ring the bell");
assert.equal(updated.note, "Ring the bell");
let failed = await call({
  method: "POST",
  headers: { ...headers, "content-type": "application/json" },
  body: JSON.stringify({ note: "Rejected" }),
});
assert.equal((await failed.json()).userErrors[0].message, "Note rejected");
assert.equal((await readCart(new Headers(headers))).note, "Ring the bell");
let cleared = await saveNote("");
assert.equal(cleared.note, "");
assert.doesNotMatch(renderCart(cleared), /data-cart-saved-note/);

let settingsHtml = renderCart(cleared, {
  cartVerticalPadding: "compact",
  cartEnableDiscountCode: false,
  cartEnableDeliveryNote: false,
  cartShowPaymentIcons: false,
});
assert.match(settingsHtml, /data-padding="compact"/);
assert.doesNotMatch(settingsHtml, /data-cart-(?:discounts|note|payment-marks)/);
let emptyHtml = renderCart(null, {
  cartEmptyCopy: "Nothing in the bag",
  cartContinueLabel: "Browse speakers",
  cartContinueLink: "/collections/speakers",
});
assert.match(emptyHtml, /Nothing in the bag/);
assert.match(emptyHtml, /href="\/collections\/speakers"/);
assert.match(emptyHtml, /Browse speakers/);
assert.match(renderCart(null), /href="\/collections"/);

let invalidCheckout = renderCart({
  ...cleared,
  checkoutUrl: "http://soundx-test.myshopify.com/checkout",
});
assert.match(invalidCheckout, /<button[^>]*disabled=""[^>]*data-cart-checkout/);
assert.match(invalidCheckout, /Checkout unavailable/);

for (let intent of ["set", "remove"]) {
  let response = await call({
    method: "POST",
    headers: { ...headers, referer: "https://soundx.test/cart" },
    body: new URLSearchParams({ intent, lineId, quantity: "4" }),
  });
  assert.ok([302, 303].includes(response.status));
  let reloaded = await readCart(new Headers(headers));
  if (intent === "set") assert.equal(reloaded.lines.nodes[0].quantity, 4);
  else assert.equal(reloaded.lines.nodes.length, 0);
}
