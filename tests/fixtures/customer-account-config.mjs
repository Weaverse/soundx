import { mock } from "bun:test";
import { deepEqual, equal, throws } from "node:assert/strict";

mock.module("server-only", () => ({}));

let { readCustomerAccountConfig } = await import(
  "../../src/lib/storefront/shopify/env.ts"
);

let source = {
  SHOP_ID: " 12345 ",
  PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID: " example-client ",
  CUSTOMER_ACCOUNT_SESSION_SECRET: " fixture-secret ",
  PUBLIC_STOREFRONT_ORIGIN: " https://local.tryhydrogen.dev:3001 ",
};

equal(readCustomerAccountConfig({}), null);
deepEqual(readCustomerAccountConfig(source), {
  shopId: "12345",
  clientId: "example-client",
  sessionSecret: "fixture-secret",
  storefrontOrigin: "https://local.tryhydrogen.dev:3001",
});

for (let name of Object.keys(source)) {
  throws(
    () => readCustomerAccountConfig({ ...source, [name]: " " }),
    /^Error: Customer Account configuration is incomplete\.$/,
  );
}
