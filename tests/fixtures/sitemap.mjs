import { mock } from "bun:test";
import assert from "node:assert/strict";

let request = Promise.withResolvers();
let shopifyCalls = [];
let weaverseCalls = [];
let active = 0;
let peak = 0;
let failure;
let origin = "https://storefront.example";

process.env.PUBLIC_SITE_URL = "https://build.example";
process.env.VERCEL_ENV = "production";
process.env.PUBLIC_STORE_DOMAIN = "soundx-test.myshopify.com";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "synthetic-private-token";
process.env.WEAVERSE_PROJECT_ID = "test-project";
process.env.WEAVERSE_HOST = "https://builder.example";

mock.module("server-only", () => ({}));
mock.module("next/server", () => ({ connection: () => request.promise }));
mock.module("next/cache", () => ({ cacheLife: () => {} }));

function page(nodes, endCursor = null) {
  return { nodes, pageInfo: { hasNextPage: endCursor !== null, endCursor } };
}

let storefrontPages = {
  SitemapProducts: [
    { products: page([{ handle: "speaker" }, { handle: "missing" }], "p") },
    {
      products: page([
        { handle: "speaker" },
        { handle: "alternate" },
        { handle: "placeholder" },
      ]),
    },
  ],
  CollectionDirectory: [
    { collections: page([{ id: "1", handle: "audio" }], "c") },
    { collections: page([{ id: "2", handle: "hidden" }]) },
  ],
  SitemapBlogs: [
    { blogs: page([{ handle: "news" }], "b") },
    { blogs: page([{ handle: "journal" }]) },
  ],
  SitemapArticles: [
    { articles: page([{ handle: "launch", blog: { handle: "news" } }], "a") },
    {
      articles: page([
        { handle: "launch", blog: { handle: "journal" } },
        { handle: "hidden", blog: { handle: "news" } },
      ]),
    },
  ],
  ShopPolicies: [
    {
      shop: {
        termsOfService: { handle: "terms-of-service", body: "<p>Terms</p>" },
        refundPolicy: { handle: "refund-policy", body: " " },
      },
    },
  ],
};

let compositions = new Map([
  ["/", ["INDEX"]],
  ["/products", ["ALL_PRODUCTS"]],
  ["/collections", ["COLLECTION_LIST"]],
  ["/about", ["CUSTOM", "about", { seo: { canonicalUrl: "/about#top" } }]],
  ["/contact", ["CUSTOM", "contact", { isFallback: true }]],
  ["/products/speaker", ["PRODUCT", "speaker"]],
  ["/products/missing", ["PRODUCT", "missing", null]],
  [
    "/products/alternate",
    ["PRODUCT", "alternate", { seo: { canonicalUrl: "/products/speaker" } }],
  ],
  [
    "/products/placeholder",
    ["PRODUCT", "placeholder", { id: "fallback_page_test" }],
  ],
  ["/collections/audio", ["COLLECTION", "audio"]],
  [
    "/collections/hidden",
    ["COLLECTION", "hidden", { seo: { robots: { index: false } } }],
  ],
  ["/blogs/news", ["BLOG", "news"]],
  ["/blogs/journal", ["BLOG", "journal"]],
  ["/blogs/news/launch", ["ARTICLE", "launch"]],
  [
    "/blogs/journal/launch",
    ["ARTICLE", "launch", { seo: { canonicalUrl: "https://other.example" } }],
  ],
  [
    "/blogs/news/hidden",
    ["ARTICLE", "hidden", { seo: { robots: { index: false } } }],
  ],
]);

globalThis.fetch = async (input, init) => {
  let fetchRequest = new Request(input, init);
  let upstream = new URL(fetchRequest.url);
  let body = await fetchRequest.json();
  if (upstream.hostname === "soundx-test.myshopify.com") {
    let operation = /\bquery (\w+)/.exec(body.query)?.[1];
    let after = body.variables?.after;
    shopifyCalls.push([operation, after]);
    assert.ok(Object.hasOwn(storefrontPages, operation));
    if (operation.startsWith("Sitemap")) {
      assert.equal(body.variables.country, "US");
      assert.equal(body.variables.language, "EN");
    }
    let data = storefrontPages[operation][after ? 1 : 0];
    if (failure === "policy" && operation === "ShopPolicies") {
      return Response.json({ data, errors: [{ message: "Unavailable" }] });
    }
    if (failure === "cursor" && operation === "SitemapArticles" && after) {
      return Response.json({ data: { articles: page([], "a") } });
    }
    return Response.json({ data });
  }

  assert.equal(upstream.pathname, "/api/public/project");
  let url = new URL(body.url);
  let { pathname } = url;
  weaverseCalls.push(pathname);
  assert.equal(url.origin, origin);
  assert.equal(url.search, "");
  assert.equal(body.projectId, "test-project");
  assert.equal(body.isDesignMode, false);
  assert.equal(body.i18n.country, "US");
  assert.equal(body.i18n.language, "EN");
  assert.equal(fetchRequest.headers.get("x-visitor-ua"), "");
  assert.equal(fetchRequest.headers.get("cookie"), null);
  assert.deepEqual(init.next, { revalidate: 60, tags: ["weaverse:page"] });
  assert.ok(compositions.has(pathname));
  let [type, handle, authored = {}] = compositions.get(pathname);
  assert.deepEqual(body.params, { type, ...(handle ? { handle } : {}) });
  active++;
  peak = Math.max(peak, active);
  await new Promise((resolve) => setTimeout(resolve, 1));
  active--;
  if (failure === "builder" && pathname === "/blogs/journal/launch") {
    return new Response(null, { status: 503 });
  }
  return Response.json({
    page:
      authored === null ? null : { id: "published", items: [], ...authored },
  });
};

let { default: sitemap } = await import("../../src/app/sitemap.ts");
let pending = sitemap();
process.env.PUBLIC_SITE_URL = origin;
request.resolve();
assert.deepEqual(
  (await pending).map(({ url }) => url),
  [
    "/",
    "/products",
    "/collections",
    "/about",
    "/products/speaker",
    "/collections/audio",
    "/blogs/news",
    "/blogs/journal",
    "/blogs/news/launch",
    "/blogs/journal/launch",
    "/policies/terms-of-service",
  ].map((path) => `${origin}${path}`),
);
assert.deepEqual(weaverseCalls.sort(), [...compositions.keys()].sort());
assert.ok(peak > 1 && peak <= 8);
for (let [operation, cursor] of [
  ["SitemapProducts", "p"],
  ["CollectionDirectory", "c"],
  ["SitemapBlogs", "b"],
  ["SitemapArticles", "a"],
]) {
  assert.deepEqual(
    shopifyCalls.filter(([name]) => name === operation),
    [
      [operation, undefined],
      [operation, cursor],
    ],
  );
}

failure = "builder";
await assert.rejects(sitemap, /Unable to load Weaverse page/);
failure = "cursor";
await assert.rejects(sitemap, /Invalid Shopify articles sitemap cursor/);
failure = "policy";
await assert.rejects(sitemap, /Could not read Shopify store policies/);

process.env.VERCEL_ENV = "preview";
let previousCalls = shopifyCalls.length + weaverseCalls.length;
assert.deepEqual(await sitemap(), []);
assert.equal(shopifyCalls.length + weaverseCalls.length, previousCalls);
