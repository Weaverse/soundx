import { mock } from "bun:test";
import assert from "node:assert/strict";

mock.module("server-only", () => ({}));
let request = Promise.resolve();
mock.module("next/server", () => ({ connection: () => request }));

let { default: robots } = await import("../../src/app/robots");
delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
delete process.env.VERCEL_ENV;

for (let buildOrigin of [undefined, "https://build.example"]) {
  if (buildOrigin) process.env.PUBLIC_SITE_URL = buildOrigin;
  else delete process.env.PUBLIC_SITE_URL;

  let connection = Promise.withResolvers();
  request = connection.promise;
  let metadata = robots();

  process.env.PUBLIC_SITE_URL = "https://runtime.example";
  connection.resolve();

  assert.deepEqual(await metadata, {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/account", "/checkout", "/admin"],
    },
    sitemap: "https://runtime.example/sitemap.xml",
  });
}

process.env.VERCEL_ENV = "preview";
assert.deepEqual(await robots(), { rules: { userAgent: "*", disallow: "/" } });
