import { mock } from "bun:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

mock.module("server-only", () => ({}));
let origin = "https://account.example.test";
let secret = "synthetic-order-fixture-secret-123456";
Object.assign(process.env, {
  SHOP_ID: "12345",
  PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID: "fixture-client",
  CUSTOMER_ACCOUNT_SESSION_SECRET: secret,
  PUBLIC_STOREFRONT_ORIGIN: origin,
});

let { proxy } = await import("../../src/proxy.ts");
let { accountOrderUrl, orderRequest } = await import(
  "../../src/app/account/account-navigation.ts"
);
let { readAccountAccess } = await import(
  "../../src/lib/storefront/shopify/customer-account-access.ts"
);
let { readAccountOrder } = await import(
  "../../src/lib/storefront/shopify/customer-account-order.ts"
);
let { createCustomerSessionManager } = await import(
  "../../src/lib/storefront/shopify/customer-account-session.ts"
);

async function session(accessToken, expiresAt = Date.now() + 120_000) {
  let manager = await createCustomerSessionManager({
    cookieHeader: null,
    sessionSecret: secret,
    storefrontOrigin: origin,
  });
  manager.setSessionItem("customerAccount", {
    tokens: { accessToken, expiresAt, refreshToken: "fixture-refresh" },
  });
  return (await manager.commit())["Set-Cookie"].split(";")[0];
}

let segment = "9007199254740993";
let id = `gid://shopify/Order/${segment}`;
let path = `/account/orders/${segment}`;
let first = await session("owner-token");
let other = await session("foreign-token");
let expired = await session("expired-token", Date.now() - 60_000);
let providerMessage = "Sensitive provider failure";
let owner = { id: "gid://shopify/Customer/1" };
let stranger = { id: "gid://shopify/Customer/2" };
let calls = [];
let scenario = "normal";
let money = (amount, currencyCode = "USD") => ({ amount, currencyCode });
let allocation = (amount, currency) => ({
  allocatedAmount: money(amount, currency),
  discountApplication: { __typename: "DiscountCodeApplication", code: "SAVE" },
});

globalThis.fetch = async (input, init) => {
  let request = new Request(input, init);
  let token = request.headers.get("authorization");
  let { query, variables } = await request.json();
  let detail = query.includes("SoundXOrderDetail");
  calls.push({ token, detail, after: variables.after });
  assert.equal(init.cache, "no-store");
  assert.equal(request.headers.get("origin"), origin);
  assert.equal(request.headers.get("cookie"), null);
  assert.match(
    request.url,
    /^https:\/\/shopify\.com\/12345\/account\/customer\/api\//,
  );
  assert.equal(variables.id, id);

  if (scenario === "rejected")
    return new Response(providerMessage, { status: 401 });
  if (scenario === "transport") throw new Error(providerMessage);
  let customer = token === "owner-token" ? owner : stranger;
  let second = Boolean(variables.after);
  let order = {
    id: scenario === "wrong-id" ? `${id}1` : id,
    customer: scenario === "changed-owner" && second ? stranger : owner,
  };
  if (detail) {
    Object.assign(order, {
      name: "#1001",
      processedAt: "2023-09-22T00:00:00Z",
      fulfillmentStatus: "UNFULFILLED",
      cancelledAt: null,
      shippingAddress: null,
      subtotal: money("10.00"),
      totalPrice: money("12.00"),
      totalTax: null,
      totalShipping: money("2.00"),
      shippingDiscountAllocations:
        scenario === "incomplete" ? undefined : [allocation("0.005")],
      lineItems: {
        nodes: [
          {
            id: second ? "line-2" : "line-1",
            title: "Headphones",
            quantity: 1,
            variantTitle: null,
            image: null,
            price: money("5.00"),
            totalPrice: money("5.00"),
            currentTotalPrice: money("5.00"),
            discountAllocations: [
              allocation(
                second ? "0.20" : "0.1",
                scenario === "mixed" && second ? "EUR" : "USD",
              ),
            ],
          },
        ],
        pageInfo: {
          hasNextPage: !second || scenario === "loop",
          endCursor: "next",
        },
      },
    });
  }
  return Response.json({
    data: {
      customer,
      order: ["missing", "denied"].includes(scenario) ? null : order,
    },
    errors:
      scenario === "denied"
        ? [
            {
              message: providerMessage,
              path: ["order"],
              extensions: { code: "ACCESS_DENIED" },
            },
          ]
        : scenario === "error"
          ? [{ message: providerMessage }]
          : undefined,
  });
};

async function visit(url, cookie, method = "GET") {
  let response = await proxy(
    new NextRequest(new URL(url, "https://incoming.example.test"), {
      method,
      headers: cookie ? { cookie } : {},
    }),
  );
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.doesNotMatch(
    JSON.stringify([...response.headers]),
    /owner-token|foreign-token|Customer\/|Sensitive|Headphones|Set-Cookie/i,
  );
  return response;
}

let paging = { ordersAfter: "abc=", addressesBefore: "def+" };
let target = `${path}?ordersAfter=abc%3D&addressesBefore=def%2B`;
assert.equal(accountOrderUrl(id, paging), target);
assert.equal(accountOrderUrl("gid://shopify/Product/123", {}), null);
assert.equal(accountOrderUrl(`${id}?key=secret`, {}), null);
let url = `${target}&ordersBefore=ignored&return_to=https://external.example`;
let route = orderRequest(segment, new URL(url, origin).searchParams);
assert.equal(
  route.back,
  "/account?ordersAfter=abc%3D&addressesBefore=def%2B#orders",
);
for (let [cookie, action, expected] of [
  [null, "login", target],
  [expired, "refresh", `${target}&refreshed=1`],
]) {
  let response = await visit(url, cookie);
  assert.equal(response.status, 307);
  let location = new URL(response.headers.get("location"));
  assert.equal(location.origin, origin);
  assert.equal(location.pathname, `/account/${action}`);
  assert.equal(location.searchParams.get("return_to"), expected);
}
for (let [query, cookie] of [
  ["refreshed=1", expired],
  ["isDesignMode=true", first],
  ["isPreviewMode=true", first],
  ["login=failed", first],
]) {
  let response = await visit(`${path}?${query}`, cookie);
  assert.equal(response.headers.get("x-middleware-next"), "1");
}
let post = await visit(path, first, "POST");
assert.equal(post.status, 405);
assert.equal(post.headers.get("allow"), "GET, HEAD");
let invalid = await visit("/account/orders/01", first);
assert.equal(invalid.status, 404);
let missingBody = await invalid.text();
assert.equal(calls.length, 0);

let retry = await visit(`${path}?refreshed=1`, first);
assert.equal(retry.headers.get("x-middleware-next"), "1");
assert.equal(calls.pop().token, "owner-token");
let access = await readAccountAccess(first);
let foreign = await readAccountAccess(other);
let [allowed, denied] = await Promise.all([
  visit(path, first),
  visit(path, other),
]);
assert.equal(allowed.headers.get("x-middleware-next"), "1");
assert.equal(denied.status, 404);
assert.equal(await denied.text(), missingBody);
assert.deepEqual(calls.map((call) => call.token).sort(), [
  "foreign-token",
  "owner-token",
]);
assert.ok(calls.every((call) => !call.detail));
assert.deepEqual(await readAccountOrder(foreign, id), { state: "missing" });
for (scenario of ["missing", "wrong-id", "denied"]) {
  let response = await visit(path, first);
  assert.equal(response.status, 404);
  assert.equal(await response.text(), missingBody);
  assert.deepEqual(await readAccountOrder(access, id), { state: "missing" });
}
let head = await visit(path, first, "HEAD");
assert.equal(head.status, 404);
assert.equal(await head.text(), "");

scenario = "normal";
let result = await readAccountOrder(access, id);
assert.equal(result.state, "ready");
assert.equal(result.data.lineItems.nodes.length, 2);
assert.deepEqual(result.savings, money("0.305"));
assert.deepEqual(result.data.totalPrice, money("12.00"));
assert.deepEqual(
  calls.slice(-2).map((call) => call.after),
  [undefined, "next"],
);
for (scenario of ["mixed", "incomplete"]) {
  assert.equal((await readAccountOrder(access, id)).savings, null);
}
scenario = "changed-owner";
assert.deepEqual(await readAccountOrder(access, id), { state: "missing" });
scenario = "loop";
assert.deepEqual(await readAccountOrder(access, id), { state: "failed" });
scenario = "rejected";
let refresh = await visit(path, first);
assert.equal(
  new URL(refresh.headers.get("location")).pathname,
  "/account/refresh",
);
let guarded = await visit(`${path}?refreshed=1`, first);
assert.equal(guarded.status, 401);
assert.equal(guarded.headers.get("location"), null);
assert.deepEqual(await readAccountOrder(access, id), { state: "unauthorized" });
for (scenario of ["error", "transport"]) {
  let response = await visit(path, first);
  assert.equal(response.status, 502);
  assert.ok(!(await response.text()).includes(providerMessage));
  assert.deepEqual(await readAccountOrder(access, id), { state: "failed" });
}
