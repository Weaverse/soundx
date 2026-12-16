import { mock } from "bun:test";
import assert from "node:assert/strict";

mock.module("server-only", () => ({}));

let { createCustomerSessionManager } = await import(
  "../../src/lib/storefront/shopify/customer-account-session.ts"
);
let { CUSTOMER_ACCOUNT_COOKIE_NAME, deriveSessionKey, sealSession } =
  await import("../../src/lib/storefront/shopify/customer-account-cookie.ts");

let options = {
  cookieHeader: null,
  sessionSecret: "fixture-customer-session-secret-0001",
  storefrontOrigin: "https://local.tryhydrogen.dev:3001",
};
let manager = await createCustomerSessionManager(options);
assert.equal(manager.getSessionOrigin(), options.storefrontOrigin);
assert.equal(manager.getSessionItem("customerAccount"), undefined);
assert.deepEqual(await manager.commit(), {});

let data = { tokens: { accessToken: "fixture-access-token" } };
manager.setSessionItem("customerAccount", data);
let header = new Headers(await manager.commit()).get("Set-Cookie");
assert.ok(header);
assert.match(header, /^soundx_customer_account=v1\./);
assert.match(header, /; HttpOnly\b/);
assert.match(header, /; Secure\b/);
assert.match(header, /; SameSite=Lax\b/);
assert.doesNotMatch(header, /fixture-access-token/);
assert.deepEqual(await manager.commit(), {});

let cookieHeader = header.split(";")[0];
let nextRequest = await createCustomerSessionManager({
  ...options,
  cookieHeader: `cart=fixture-cart; ${cookieHeader}`,
});
assert.deepEqual(nextRequest.getSessionItem("customerAccount"), data);
assert.deepEqual(await nextRequest.commit(), {});

let wrongKey = await createCustomerSessionManager({
  ...options,
  cookieHeader,
  sessionSecret: "fixture-customer-session-secret-0002",
});
assert.equal(wrongKey.getSessionItem("customerAccount"), undefined);

let [cookieName, encryptedValue] = cookieHeader.split("=");
let index = 4;
let tamperedValue =
  encryptedValue.slice(0, index) +
  (encryptedValue[index] === "A" ? "B" : "A") +
  encryptedValue.slice(index + 1);
let expiredValue = await sealSession(
  { customerAccount: data },
  await deriveSessionKey(options.sessionSecret),
  0,
);
for (let unusableCookie of [
  `${cookieName}=${tamperedValue}`,
  `${CUSTOMER_ACCOUNT_COOKIE_NAME}=${expiredValue}`,
  `${cookieHeader}; ${cookieHeader}`,
]) {
  let request = await createCustomerSessionManager({
    ...options,
    cookieHeader: unusableCookie,
  });
  assert.equal(request.getSessionItem("customerAccount"), undefined);
}

nextRequest.removeSessionItem("customerAccount");
let deletion = new Headers(await nextRequest.commit()).get("Set-Cookie");
assert.ok(deletion);
assert.match(deletion, /^soundx_customer_account=;/);
assert.match(deletion, /; Max-Age=0\b/);
assert.match(deletion, /; Secure\b/);

manager.setSessionItem("customerAccount", { accessToken: "x".repeat(4000) });
await assert.rejects(manager.commit(), /exceeds its size bound/);
