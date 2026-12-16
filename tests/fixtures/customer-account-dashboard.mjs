import { mock } from "bun:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

let requestHeaders;
mock.module("server-only", () => ({}));
mock.module("next/headers", () => ({ headers: async () => requestHeaders }));

let origin = "https://account.example.test";
let secret = "synthetic-dashboard-fixture-secret";
let { readAccountAccess } = await import(
  "../../src/lib/storefront/shopify/customer-account-access.ts"
);
let { readAccountDashboard } = await import(
  "../../src/lib/storefront/shopify/customer-account-dashboard.ts"
);
let { createCustomerSessionManager } = await import(
  "../../src/lib/storefront/shopify/customer-account-session.ts"
);
let { accountPaging, accountRefreshUrl, accountPageLinks } = await import(
  "../../src/app/account/account-navigation.ts"
);
let { saveProfile, saveAddress, removeAddress } = await import(
  "../../src/app/account/actions.ts"
);
let { proxy } = await import("../../src/proxy.ts");

for (let name of [
  "SHOP_ID",
  "PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID",
  "CUSTOMER_ACCOUNT_SESSION_SECRET",
  "PUBLIC_STOREFRONT_ORIGIN",
]) {
  delete process.env[name];
}
assert.equal((await readAccountAccess(null)).state, "unavailable");
Object.assign(process.env, {
  SHOP_ID: "12345",
  PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID: "fixture-client",
  CUSTOMER_ACCOUNT_SESSION_SECRET: secret,
  PUBLIC_STOREFRONT_ORIGIN: origin,
});

async function cookie(accessToken, expiresAt = Date.now() + 120_000) {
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

let firstCookie = await cookie("first");
let secondCookie = await cookie("second");
let badCookie = await cookie("rejected");
let expiredCookie = await cookie("expired", Date.now() - 10_000);
let addressId = "gid://shopify/CustomerAddress/101";
let providerMessage = "Raw provider message with private account details";
let shopifyCalls = [];
globalThis.fetch = async (input, init) => {
  let request = new Request(input, init);
  let credential = request.headers.get("authorization");
  let { query, variables } = await request.json();
  shopifyCalls.push({ credential, variables });
  assert.equal(init.cache, "no-store");
  assert.equal(request.headers.get("origin"), origin);
  assert.equal(request.headers.get("cookie"), null);
  assert.match(
    request.url,
    /^https:\/\/shopify\.com\/12345\/account\/customer\/api\//,
  );
  if (query.includes("SoundXAccountDashboard") && /\blegacyFee\b/.test(query)) {
    return Response.json(
      {
        errors: [
          {
            message: "Field 'legacyFee' doesn't exist on type 'LineItem'",
            extensions: { code: "undefinedField" },
          },
        ],
      },
      { status: 400 },
    );
  }
  if (credential === "rejected") {
    return Response.json({
      data: { customer: { firstName: providerMessage } },
      errors: [{ message: providerMessage }],
    });
  }
  if (query.includes("customerUpdate(")) {
    if (variables.input.firstName === "Rejected") {
      return Response.json({
        data: {
          customerUpdate: {
            customer: null,
            userErrors: [{ message: providerMessage }],
          },
        },
      });
    }
    return Response.json({
      data: { customerUpdate: { customer: variables.input, userErrors: [] } },
    });
  }
  if (query.includes("customerAddressUpdate(")) {
    return Response.json({
      data: {
        customerAddressUpdate: {
          customerAddress:
            credential === "first" && variables.addressId === addressId
              ? { id: addressId }
              : null,
          userErrors:
            credential === "first" ? [] : [{ message: providerMessage }],
        },
      },
    });
  }
  if (query.includes("customerAddressCreate(")) {
    return Response.json({
      data: {
        customerAddressCreate: {
          customerAddress: { id: "gid://shopify/CustomerAddress/102" },
          userErrors: [],
        },
      },
    });
  }
  if (query.includes("customerAddressDelete(")) {
    return Response.json({
      data: {
        customerAddressDelete: { deletedAddressId: null, userErrors: [] },
      },
    });
  }
  return Response.json({
    data: { customer: { firstName: credential, lastName: "Fixture" } },
  });
};

assert.equal((await readAccountAccess(null)).state, "signed-out");
assert.equal((await readAccountAccess(expiredCookie)).state, "refreshable");
assert.equal(shopifyCalls.length, 0);

let paging = accountPaging({
  ordersAfter: "order-cursor=",
  ordersBefore: "ignore-conflicting-direction",
  addressesAfter: "address-cursor=",
  return_to: "https://external.example.test",
});
let refresh = new URL(accountRefreshUrl(paging, undefined), origin);
assert.equal(refresh.pathname, "/account/refresh");
let target = new URL(refresh.searchParams.get("return_to"), origin);
assert.equal(target.origin, origin);
assert.equal(target.pathname, "/account");
assert.deepEqual(Object.fromEntries(target.searchParams), {
  ...paging,
  refreshed: "1",
});
assert.equal(
  accountRefreshUrl(paging, target.searchParams.get("refreshed")),
  null,
);
assert.deepEqual(
  accountPaging({
    ordersAfter: "https://example.test",
    addressesAfter: ["a", "b"],
  }),
  {},
);
assert.equal(
  accountPageLinks(paging, "orders", {
    hasNextPage: true,
    hasPreviousPage: false,
    endCursor: "next=",
  }).next,
  "/account?ordersAfter=next%3D&addressesAfter=address-cursor%3D#orders",
);

let results = await Promise.all(
  [firstCookie, secondCookie, badCookie].map(async (session) => {
    let account = await readAccountAccess(session);
    assert.equal(account.state, "signed-in");
    return readAccountDashboard(account, paging);
  }),
);
assert.equal(results[0].data.firstName, "first");
assert.equal(results[1].data.firstName, "second");
assert.deepEqual(results[2], { state: "failed" });
assert.equal(shopifyCalls[0].variables.ordersFirst, 2);
assert.equal(shopifyCalls[0].variables.ordersAfter, "order-cursor=");

let form = new FormData();
form.set("firstName", "Updated");
form.set("lastName", "Fixture");
requestHeaders = new Headers({
  cookie: firstCookie,
  origin: "https://external.example.test",
});
assert.equal(await saveProfile(null, form), "unauthorized");
requestHeaders = new Headers({
  cookie: firstCookie,
  origin,
  "x-soundx-search-studio": "isDesignMode=true",
});
assert.equal(await saveProfile(null, form), "unauthorized");
requestHeaders = new Headers({ origin });
assert.equal(await saveProfile(null, form), "unauthorized");
assert.equal(shopifyCalls.length, 3);

requestHeaders = new Headers({ cookie: firstCookie, origin });
assert.equal(await saveProfile(null, form), "success");
form.set("firstName", "Rejected");
assert.equal(await saveProfile(null, form), "failed");
form.set("firstName", "   ");
assert.equal(await saveProfile(null, form), "invalid");
assert.equal(shopifyCalls.length, 5);

for (let [field, value] of Object.entries({
  firstName: "Updated",
  address1: "123 Fixture Way",
  city: "Paris",
  zip: "75001",
  countryCode: "fr",
  phoneNumber: "+33 (1) 45 00 00 00",
  defaultAddress: "on",
}))
  form.set(field, value);
assert.equal(
  await saveAddress("gid://shopify/Order/101", null, form),
  "invalid",
);
assert.equal(await saveAddress(addressId, null, form), "success");
let { variables } = shopifyCalls.at(-1);
assert.equal(variables.address.countryCode, "FR");
assert.equal(variables.address.phoneNumber, "+33145000000");
assert.equal(variables.defaultAddress, true);
assert.equal(await saveAddress(null, null, form), "success");
assert.equal(await removeAddress(addressId, null), "failed");
requestHeaders = new Headers({ cookie: secondCookie, origin });
assert.equal(await saveAddress(addressId, null, form), "failed");

let document = await proxy(
  new NextRequest(`${origin}/account?isDesignMode=true&ordersAfter=secret`, {
    headers: {
      cookie: firstCookie,
      rsc: "1",
      "x-soundx-search-studio": "untrusted",
    },
  }),
);
assert.match(document.headers.get("cache-control"), /\bno-store\b/);
assert.equal(
  document.headers.get("x-middleware-request-x-soundx-search-studio"),
  "isDesignMode=true",
);
let previewPost = await proxy(
  new NextRequest(`${origin}/account?isPreviewMode=true`, { method: "POST" }),
);
assert.equal(previewPost.status, 403);
assert.match(previewPost.headers.get("cache-control"), /\bno-store\b/);
let accountPost = await proxy(
  new NextRequest(`${origin}/account`, { method: "POST" }),
);
assert.match(accountPost.headers.get("cache-control"), /\bno-store\b/);
