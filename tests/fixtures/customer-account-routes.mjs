import { mock } from "bun:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createShopifyRequestContext } from "@shopify/hydrogen";
import { NextRequest } from "next/server";

mock.module("server-only", () => ({}));

let origin = "https://soundx-fixture.example";
let shopId = "12345";
let clientId = "fixture-client";
let issuer = `https://shopify.com/authentication/${shopId}`;
let secret = "fixture-customer-account-routes-secret";

let { proxy } = await import("../../src/proxy.ts");
let { getCustomerSession } = await import(
  "../../src/lib/storefront/shopify/customer-account.ts"
);
let { createReadonlyCustomerSessionManager } = await import(
  "../../src/lib/storefront/shopify/customer-account-session.ts"
);
let { SHOPIFY_READ_LOCALE } = await import(
  "../../src/lib/storefront/shopify/env.ts"
);

for (let name of [
  "SHOP_ID",
  "PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID",
  "CUSTOMER_ACCOUNT_SESSION_SECRET",
  "PUBLIC_STOREFRONT_ORIGIN",
]) {
  delete process.env[name];
}
let disabled = await proxy(new NextRequest(`${origin}/account/login`));
assert.equal(disabled.status, 404);
assert.match(disabled.headers.get("cache-control"), /\bno-store\b/);

Object.assign(process.env, {
  SHOP_ID: shopId,
  PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID: clientId,
  CUSTOMER_ACCOUNT_SESSION_SECRET: secret,
  PUBLIC_STOREFRONT_ORIGIN: origin,
  PUBLIC_STORE_DOMAIN: "soundx-fixture.myshopify.com",
  PRIVATE_STOREFRONT_API_TOKEN: "fixture-storefront-token",
});

let authorizationUrl;
let tokenCalls = 0;
globalThis.fetch = async (input, init) => {
  tokenCalls += 1;
  let outgoing = new Request(input, init);
  assert.equal(outgoing.url, `${issuer}/oauth/token`);
  assert.equal(outgoing.headers.get("origin"), origin);
  assert.equal(outgoing.method, "POST");
  let form = new URLSearchParams(await outgoing.text());
  assert.equal(form.get("grant_type"), "authorization_code");
  assert.equal(form.get("code"), "fixture-authorization-code");
  assert.equal(form.get("redirect_uri"), `${origin}/account/authorize`);
  assert.equal(
    createHash("sha256").update(form.get("code_verifier")).digest("base64url"),
    authorizationUrl.searchParams.get("code_challenge"),
  );

  let payload = Buffer.from(
    JSON.stringify({
      nonce: authorizationUrl.searchParams.get("nonce"),
      aud: clientId,
      iss: issuer,
      exp: Math.floor(Date.now() / 1000) + 600,
    }),
  ).toString("base64url");
  return Response.json({
    access_token: "fixture-access-token",
    refresh_token: "fixture-refresh-token",
    id_token: `fixture.${payload}.fixture`,
    expires_in: 600,
  });
};

let account = await proxy(new NextRequest(`${origin}/account`));
assert.equal(account.headers.get("x-middleware-next"), "1");
assert.equal(account.headers.get("cache-control"), "private, no-store");

let login = await proxy(new NextRequest(`${origin}/account/login`));
assert.equal(login.status, 303);
assert.match(login.headers.get("cache-control"), /\bprivate\b.*\bno-store\b/);
authorizationUrl = new URL(login.headers.get("location"));
assert.equal(
  `${authorizationUrl.origin}${authorizationUrl.pathname}`,
  `${issuer}/oauth/authorize`,
);
assert.equal(
  authorizationUrl.searchParams.get("redirect_uri"),
  `${origin}/account/authorize`,
);
assert.equal(
  authorizationUrl.searchParams.get("code_challenge_method"),
  "S256",
);
let pendingCookie = login.headers.get("set-cookie");
assert.match(pendingCookie, /^soundx_customer_account=v1\./);
assert.match(pendingCookie, /; SameSite=Lax\b/);
assert.match(pendingCookie, /; Secure\b/);

let callbackUrl = new URL(`${origin}/account/authorize`);
callbackUrl.searchParams.set("code", "fixture-authorization-code");
callbackUrl.searchParams.set(
  "state",
  authorizationUrl.searchParams.get("state"),
);
let missingSession = await proxy(new NextRequest(callbackUrl));
assert.equal(
  missingSession.headers.get("location"),
  `${origin}/account?login=failed`,
);
assert.equal(tokenCalls, 0);

let callback = await proxy(
  new NextRequest(callbackUrl, {
    headers: { cookie: pendingCookie.split(";")[0] },
  }),
);
assert.equal(callback.status, 303);
assert.equal(callback.headers.get("location"), `${origin}/account`);
assert.match(
  callback.headers.get("cache-control"),
  /\bprivate\b.*\bno-store\b/,
);
assert.equal(tokenCalls, 1);
let signedInCookie = callback.headers.get("set-cookie");
assert.match(signedInCookie, /^soundx_customer_account=v1\./);
assert.doesNotMatch(signedInCookie, /fixture-access-token/);
let cookie = signedInCookie.split(";")[0];
let session = await createReadonlyCustomerSessionManager({
  cookieHeader: cookie,
  sessionSecret: secret,
});
let requestContext = createShopifyRequestContext({
  request: { headers: new Headers({ cookie }) },
  i18n: SHOPIFY_READ_LOCALE,
});
assert.equal(
  await getCustomerSession().isLoggedIn(session, requestContext),
  true,
);
assert.deepEqual(Object.keys(session), ["getSessionItem"]);

let getLogout = await proxy(new NextRequest(`${origin}/account/logout`));
assert.equal(getLogout.status, 405);
assert.equal(getLogout.headers.get("allow"), "POST");
let forbidden = await proxy(
  new NextRequest(`${origin}/account/logout`, {
    method: "POST",
    headers: { cookie, origin: "https://another.example" },
  }),
);
assert.equal(forbidden.status, 403);
assert.equal(forbidden.headers.get("set-cookie"), null);

let logout = await proxy(
  new NextRequest(`${origin}/account/logout`, {
    method: "POST",
    headers: { cookie, origin },
    body: "",
  }),
);
assert.equal(logout.status, 303);
assert.match(
  logout.headers.get("set-cookie"),
  /^soundx_customer_account=;.*; Max-Age=0\b/,
);
let logoutUrl = new URL(logout.headers.get("location"));
assert.equal(`${logoutUrl.origin}${logoutUrl.pathname}`, `${issuer}/logout`);
assert.equal(
  new URL(logoutUrl.searchParams.get("post_logout_redirect_uri")).origin,
  origin,
);
