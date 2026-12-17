import { mock } from "bun:test";
import assert from "node:assert/strict";
import {
  createPredictiveSearchStore,
  getPredictiveSearchItemUrl,
} from "@shopify/hydrogen";
import { WeaverseNextRootProvider } from "@weaverse/hydrogen/next";
import * as nextServer from "next/server";
import { createElement } from "react";
import { renderToReadableStream } from "react-dom/server";

mock.module("server-only", () => ({}));
let { NextRequest, NextResponse } = nextServer;
mock.module("next/server", () => ({
  NextRequest,
  NextResponse,
  connection: async () => {},
}));
mock.module("next/navigation", () => ({
  useRouter: () => ({ push() {} }),
}));

let {
  fetchPredictiveSuggestions,
  parsePopularKeywords,
  readSearchTerm,
  searchResourceHref,
} = await import("../../src/lib/storefront/search");
let { SHOPIFY_ROUTE_TEMPLATES } = await import(
  "../../src/lib/storefront/shopify/route-templates"
);
let { themeSchema } = await import("../../src/lib/weaverse/theme-schema");
let { config, proxy } = await import("../../src/proxy");
let { default: SearchPage } = await import("../../src/app/search/page");

assert.deepEqual(
  parsePopularKeywords("  Café, \r\n café , Tokyo\n  Soný, ignored"),
  ["Café", "Tokyo", "Soný"],
);
assert.deepEqual(parsePopularKeywords(" ,\r\n "), []);
assert.equal(readSearchTerm(["  sound ", "other"]), "sound");

let product = {
  __typename: "Product",
  id: "gid://shopify/Product/1",
  handle: "speaker",
  title: "Studio speaker",
  trackingParameters: "pr_seq=one%2Btwo",
  onlineStoreUrl: null,
  selectedOrFirstAvailableVariant: {
    image: null,
    price: { amount: "29.99", currencyCode: "USD" },
  },
  featuredImage: { url: "https://cdn.shopify.com/speaker.jpg", altText: null },
};
let collection = {
  __typename: "Collection",
  id: "gid://shopify/Collection/1",
  handle: "speakers",
  title: "Speakers",
  trackingParameters: "pr_seq=one%2Btwo",
  image: null,
};
let suggestion = {
  __typename: "SearchQuerySuggestion",
  text: "wireless speakers",
  trackingParameters: "pr_seq=one%2Btwo",
};

assert.equal(
  searchResourceHref(product, "sound"),
  "/products/speaker?q=sound&pr_seq=one%2Btwo",
);
assert.equal(searchResourceHref({ __typename: "Page" }, "sound"), undefined);
for (let handle of [
  "",
  ".",
  "..",
  "products/speaker",
  "speaker?redirect",
  "speaker#fragment",
]) {
  assert.equal(searchResourceHref({ ...product, handle }, "sound"), undefined);
}
assert.equal(
  searchResourceHref(
    { ...product, onlineStoreUrl: "https://shop.example/products/speaker" },
    "sound & audio",
  ),
  "/products/speaker?q=sound+%26+audio&pr_seq=one%2Btwo",
);
assert.equal(
  searchResourceHref(collection, "sound"),
  "/collections/speakers?q=sound&pr_seq=one%2Btwo",
);
assert.equal(
  getPredictiveSearchItemUrl(suggestion, { routes: SHOPIFY_ROUTE_TEMPLATES }),
  "/search?q=wireless+speakers&pr_seq=one%2Btwo",
);

delete process.env.PUBLIC_STORE_DOMAIN;
delete process.env.PRIVATE_STOREFRONT_API_TOKEN;
assert.deepEqual(config.matcher, [
  "/((?!_next/static|_next/image|_next/data).*)",
]);
let studioSearch = await proxy(
  new NextRequest(
    "https://soundx.example/search?q=head&isDesignMode=true&weaverseVersion=one&weaverseVersion=two",
    { headers: { "x-soundx-search-studio": "isDesignMode=false" } },
  ),
);
assert.equal(
  studioSearch.headers.get("x-middleware-request-x-soundx-search-studio"),
  "isDesignMode=true&weaverseVersion=one&weaverseVersion=two",
);
let collectionRoute = await proxy(
  new NextRequest("https://soundx.example/collections", {
    headers: { "x-soundx-search-studio": "isDesignMode=true" },
  }),
);
assert.equal(collectionRoute.headers.get("x-middleware-next"), "1");
assert.equal(
  collectionRoute.headers.get("x-middleware-request-x-soundx-search-studio"),
  null,
);
let request = new NextRequest(
  "https://soundx.example/api/predictive-search?q=%20sound%20",
);
let unavailable = await proxy(request);
assert.equal(unavailable.status, 503);
assert.equal(unavailable.headers.get("cache-control"), "no-store");

process.env.PUBLIC_STORE_DOMAIN = "soundx-fixture.myshopify.com";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "fixture-token";
let calls = [];
globalThis.fetch = async (input, init) => {
  let outgoing = new Request(input, init);
  let url = new URL(outgoing.url);
  assert.equal(url.hostname, process.env.PUBLIC_STORE_DOMAIN);
  if (url.pathname === "/.well-known/ucp") {
    let headers = { "Content-Type": "application/json" };
    return outgoing.method === "HEAD"
      ? new Response(null, { headers })
      : Response.json({ ucp: { version: "2026-08-25" } }, { headers });
  }
  let body = await outgoing.json();
  calls.push(body);
  let products = [product];
  let collections = [collection];
  return Response.json(
    {
      data: {
        predictiveSearch: {
          products,
          collections,
          queries: [{ ...suggestion, styledText: "<b>wireless</b> speakers" }],
          articles: [],
          pages: [
            {
              __typename: "Page",
              id: "gid://shopify/Page/1",
              title: "Returns",
              handle: "returns",
            },
          ],
        },
      },
    },
    { headers: { "x-fixture-shopify": "preserved" } },
  );
};

let ucpUrl = "https://soundx.example/.well-known/ucp";
let ucpHead = await proxy(new NextRequest(ucpUrl, { method: "HEAD" }));
assert.equal(ucpHead.status, 200);
assert.equal(await ucpHead.text(), "");
assert.match(ucpHead.headers.get("cache-control"), /^public/);
let ucpGet = await proxy(new NextRequest(ucpUrl));
assert.equal(ucpGet.status, 200);
assert.equal((await ucpGet.json()).ucp.version, "2026-08-25");

let blank = await proxy(
  new NextRequest("https://soundx.example/api/predictive-search?q=%20"),
);
assert.equal((await blank.json()).total, 0);
assert.equal(calls.length, 0);

let response = await proxy(request);
assert.equal(response.status, 200);
assert.equal(response.headers.get("x-fixture-shopify"), "preserved");
let suggestions = await response.json();
assert.equal(suggestions.term, "sound");
assert.equal(suggestions.items.products[0].onlineStoreUrl, null);
assert.equal(suggestions.items.pages[0].handle, "returns");
assert.deepEqual(calls[0].variables, {
  term: "sound",
  limit: 5,
  limitScope: "EACH",
  types: ["QUERY", "PRODUCT", "COLLECTION", "PAGE"],
  unavailableProducts: "LAST",
  country: "US",
  language: "EN",
});
assert.match(calls[0].query, /featuredImage/);
assert.match(calls[0].query, /trackingParameters/);

async function renderSearch(q) {
  let stream = await renderToReadableStream(
    createElement(
      WeaverseNextRootProvider,
      { themeSchema },
      createElement(SearchPage, { searchParams: Promise.resolve({ q }) }),
    ),
  );
  await stream.allReady;
  return new Response(stream).text();
}

let blankPage = await renderSearch("  ");
let form = blankPage.match(/<form\b[^>]*>/)?.[0];
assert.ok(form);
assert.match(form, /\saction="\/search"/);
assert.equal(
  form.match(/\smethod="([^"]+)"/i)?.[1].toLowerCase() ?? "get",
  "get",
);
assert.match(blankPage, /Search by product name\./);
assert.equal(calls.length, 1);

// Use the real Hydrogen store and a fetch that stalls until its signal fires.
let predictive = createPredictiveSearchStore({
  debounceInMs: 0,
  fetch: fetchPredictiveSuggestions,
});
let firstSignal;
globalThis.fetch = async (url, { signal }) => {
  if (!firstSignal) {
    firstSignal = signal;
    return new Promise((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
    });
  }
  let term = new URL(url, "https://soundx.example").searchParams.get("q");
  return Response.json({ term, items: { queries: ["headphones"] } });
};
let guard = setTimeout(() => {
  throw new Error("Predictive search failed to leave loading");
}, 4500);
try {
  await predictive.search("head");
  assert.equal(firstSignal.reason.name, "TimeoutError");
  assert.equal(predictive.getState().status, "error");
  await predictive.search("head");
  assert.equal(predictive.getState().status, "success");
  assert.deepEqual(predictive.getState().result.items.queries, ["headphones"]);
} finally {
  clearTimeout(guard);
  predictive.destroy();
}
