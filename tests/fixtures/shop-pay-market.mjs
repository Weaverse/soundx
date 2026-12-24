import { mock } from "bun:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("server-only", () => ({}));
process.env.PUBLIC_STORE_DOMAIN = "shop-pay-fixture.myshopify.com";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "fixture";

let market;
let pending = false;
let marketProvider = await import(
  "../../src/components/market/market-provider.tsx"
);
mock.module("../../src/components/market/market-provider.tsx", () => ({
  ...marketProvider,
  useMarket: () => market,
  useMarketChange: () => ({ pending }),
}));
let weaverse = await import("@weaverse/hydrogen/next");
mock.module("@weaverse/hydrogen/next", () => ({
  ...weaverse,
  useWeaverse: () => ({
    dataContext: {
      product: { selected: { id: "gid://shopify/ProductVariant/1" } },
    },
  }),
  useTranslation: () => ({ t: (key) => key }),
}));
let { proxy } = await import("../../src/proxy");
let { PRODUCT_PURCHASE } = await import(
  "../../src/sections/main-product/context"
);
let { ProductShopPay } = await import(
  "../../src/sections/main-product/shop-pay"
);

function render() {
  return renderToStaticMarkup(
    createElement(
      PRODUCT_PURCHASE.Provider,
      {
        value: {
          quantity: "2",
          isAvailable: true,
          maxQuantity: 5,
          pending: false,
        },
      },
      createElement(ProductShopPay, { showShopPay: true }),
    ),
  );
}

let checkoutCountry = "checkout[shipping_address][country]";
for (let [country, currency] of [
  ["US", "USD"],
  ["VN", "VND"],
]) {
  market = { applied: { country, language: "EN", currency }, countries: [] };
  let href = render().match(/<a href="([^"]+)"/)?.[1];
  assert.ok(href);
  let request = new NextRequest(
    new URL(href.replaceAll("&amp;", "&"), "https://soundx.example"),
  );
  assert.equal(request.headers.has("cookie"), false);
  let response = await proxy(request);
  assert.equal(response.status, 302);
  let destination = new URL(response.headers.get("location"));
  assert.equal(destination.origin, "https://shop-pay-fixture.myshopify.com");
  assert.equal(destination.pathname, "/cart/1:2");
  assert.equal(destination.searchParams.get("payment"), "shop_pay");
  assert.equal(destination.searchParams.get(checkoutCountry), country);

  if (country === "US") {
    pending = true;
    let switching = render();
    assert.match(
      switching,
      /<button\b[^>]*aria-label="Buy with Shop Pay"[^>]*disabled/,
    );
    assert.doesNotMatch(switching, /\bhref=/);
    pending = false;
  }
}
