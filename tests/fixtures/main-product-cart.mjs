import { mock } from "bun:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

mock.module("server-only", () => ({}));

process.env.PUBLIC_STORE_DOMAIN = "soundx-test.myshopify.com";
process.env.PUBLIC_STOREFRONT_API_TOKEN = "synthetic-public-token";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "synthetic-private-token";

let { proxy } = await import("../../src/proxy");
let merchandiseId = "gid://shopify/ProductVariant/7";
let cartId = "gid://shopify/Cart/test-cart?key=test";
let quantity = 0;
let cart = () => ({
  id: cartId,
  totalQuantity: quantity,
  lines: {
    nodes: [
      {
        id: "gid://shopify/CartLine/1",
        merchandise: { id: merchandiseId },
        quantity,
      },
    ],
  },
});

globalThis.fetch = async (input, init) => {
  let request = new Request(input, init);
  assert.equal(new URL(request.url).hostname, "soundx-test.myshopify.com");
  assert.equal(
    request.headers.get("x-shopify-storefront-access-token"),
    "synthetic-public-token",
  );
  assert.equal(request.headers.has("shopify-storefront-private-token"), false);
  let { query, variables } = await request.json();
  if (query.includes("mutation CartCreate")) {
    assert.deepEqual(variables.input.lines, [{ merchandiseId, quantity: 2 }]);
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
