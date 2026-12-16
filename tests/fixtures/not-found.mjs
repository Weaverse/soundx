import { mock } from "bun:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

mock.module("server-only", () => ({}));
let { proxy } = await import("../../src/proxy");
let { findNotFoundRedirect, NOT_FOUND_URL_HEADER } = await import(
  "../../src/lib/storefront/shopify/not-found"
);

process.env.PUBLIC_STORE_DOMAIN = "soundx-fixture.myshopify.com";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "fixture-token";
let queries = [];
globalThis.fetch = async (input, init) => {
  let { variables } = await new Request(input, init).json();
  queries.push(variables.query);
  let edges =
    variables.query === "path:/old" ? [{ node: { target: "/contact" } }] : [];
  return Response.json({ data: { urlRedirects: { edges } } });
};

async function forward(path, method = "GET", headers = {}) {
  let request = new NextRequest(`https://soundx.example${path}`, {
    method,
    headers: { ...headers, [NOT_FOUND_URL_HEADER]: "https://spoof.test/old" },
  });
  let response = await proxy(request);
  assert.equal(response.headers.get("x-middleware-next"), "1");
  assert.equal(response.headers.has(NOT_FOUND_URL_HEADER), false);
  let url = response.headers.get(
    `x-middleware-request-${NOT_FOUND_URL_HEADER}`,
  );
  let forwarded = new Headers(headers);
  if (url) forwarded.set(NOT_FOUND_URL_HEADER, url);
  return forwarded;
}

await forward("/collections");
let missing = await forward("/old?tag=a&tag=b", "GET", { accept: "text/html" });
assert.equal(
  missing.get(NOT_FOUND_URL_HEADER),
  "https://soundx.example/old?tag=a&tag=b",
);
let admin = await proxy(new NextRequest("https://soundx.example/admin"));
assert.equal(admin.status, 301);
assert.equal(
  admin.headers.get("location"),
  "https://soundx-fixture.myshopify.com/admin",
);

for (let headers of [
  await forward("/old", "POST"),
  await forward("/old", "DELETE"),
  await forward("/api/old"),
  await forward("/old", "GET", { accept: "application/json" }),
  await forward("/old", "GET", { "sec-fetch-dest": "image" }),
  await forward("/old?isDesignMode=true"),
  await forward("/old?weaverseDraftToken=fixture-draft-token"),
]) {
  assert.equal(await findNotFoundRedirect(headers), null);
}
assert.deepEqual(queries, []);
assert.equal(await findNotFoundRedirect(missing), "/contact?tag=a&tag=b");
assert.equal(await findNotFoundRedirect(await forward("/gone", "HEAD")), null);
let flight = await forward("/products/gone", "GET", {
  "sec-fetch-dest": "empty",
});
flight.set("rsc", "1");
assert.equal(await findNotFoundRedirect(flight), null);
assert.deepEqual(queries, ["path:/old", "path:/gone", "path:/products/gone"]);

delete process.env.PRIVATE_STOREFRONT_API_TOKEN;
assert.equal(await findNotFoundRedirect(missing), null);
