import { mock } from "bun:test";
import assert from "node:assert/strict";
import {
  createWeaverseNextClient,
  useThemeSettings,
} from "@weaverse/hydrogen/next";
import { createElement, Suspense, use } from "react";
import { renderToReadableStream } from "react-dom/server";

// 6.2.0 bundles the binder used by the renderer without re-exporting it.
let { bindWeaverseNextStudioRuntime } = await import(
  new URL(
    "./next-client-boundary.mjs",
    import.meta.resolve("@weaverse/hydrogen/next"),
  )
);

mock.module("server-only", () => ({}));
mock.module("next/server", () => ({ connection: async () => {} }));
mock.module("next/navigation", () => ({
  useRouter: () => ({ push() {} }),
}));
mock.module("next/headers", () => ({
  headers: async () => new Headers({ host: "soundx.example" }),
}));

let { default: SearchPage } = await import("../../src/app/search/page");
let { GET } = await import(
  "../../src/app/api/main-collection/[...listing]/route"
);
let { readSearchResults } = await import(
  "../../src/lib/storefront/shopify/search"
);
let { MAIN_COLLECTION_CONTEXT } = await import(
  "../../src/sections/main-collection/data-context"
);
let { PAGINATION_CONTEXT } = await import(
  "../../src/sections/main-collection/pagination"
);
let { default: ProductGrid } = await import(
  "../../src/sections/main-collection/product-grid"
);
let { themeSchema } = await import("../../src/lib/weaverse/theme-schema");
let { WeaverseRoot } = await import("../../src/lib/weaverse/root");
let { loadWeaversePage } = await import("../../src/lib/weaverse/server");

process.env.WEAVERSE_PROJECT_ID = "fixture-project";
process.env.WEAVERSE_HOST = "https://fixture.weaverse.dev";
process.env.PUBLIC_STORE_DOMAIN = "soundx-fixture.myshopify.com";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "fixture-token";
let price = { amount: "29.99", currencyCode: "USD" };
let fixture = (number, availableForSale = true) => ({
  __typename: "Product",
  id: `gid://shopify/Product/${number}`,
  title: `Studio speaker ${number}`,
  handle: `speaker-${number}`,
  vendor: "SoundX",
  trackingParameters: "pr_seq=one%2Btwo&pr_ref=a%26b&pr_seq=three%2Ffour",
  onlineStoreUrl:
    number === 1
      ? "https://shop.example/legacy/speaker?q=stale&variant=1%2B2#specs"
      : number === 3
        ? "https://["
        : null,
  availableForSale,
  totalInventory: availableForSale ? 5 : 0,
  featuredImage:
    number <= 3
      ? {
          url: `https://cdn.shopify.com/speaker-${number}.jpg`,
          altText: "Speaker",
        }
      : null,
  images: { nodes: [] },
  options: [],
  variants: { nodes: [] },
  priceRange: { minVariantPrice: price },
});
let facets = [
  {
    id: "availability",
    label: "Inventory",
    type: "LIST",
    values: [
      {
        id: "in",
        label: "Ready to ship",
        count: 9,
        input: '{"available":true}',
      },
      {
        id: "out",
        label: "Unavailable",
        count: 1,
        input: '{"available":false}',
      },
    ],
  },
  {
    id: "price",
    label: "Price",
    type: "PRICE_RANGE",
    values: [
      {
        id: "range",
        label: "Price",
        count: 0,
        input: '{"price":{"min":0,"max":100}}',
      },
    ],
  },
  {
    id: "vendor",
    label: "Vendor",
    type: "LIST",
    values: [
      {
        id: "soundx",
        label: "SoundX",
        count: 1,
        input: '{"productVendor":"SoundX"}',
      },
    ],
  },
  {
    id: "finish",
    label: "Color",
    type: "LIST",
    values: [
      {
        id: "silver",
        label: "Silver",
        count: 1,
        input: '{"variantOption":{"name":"Finish","value":"Silver"}}',
      },
    ],
  },
];

let catalog = [
  ...Array.from({ length: 32 }, (_, index) => fixture(index + 1)),
  ...Array.from({ length: 10 }, (_, index) => ({
    ...fixture(index + 101, index !== 0),
    title: `Headphones ${index + 1}`,
  })),
  ...Array.from({ length: 1000 }, (_, index) => ({
    ...fixture(index + 1001),
    title: `CAP ${index + 1}`,
  })),
  { ...fixture(2001), title: "SOUNDX Voyage 45" },
  { ...fixture(2002), title: 'Desk * "OR" Kit' },
];
let calls = [];
let indexCalls = [];
let compositionCalls = [];
let authoredPage;
let invalidStock = false;
let emptyFiltered = false;
let fail = "";
globalThis.fetch = async (input, init) => {
  let outgoing = new Request(input, init);
  let requestUrl = new URL(outgoing.url);
  if (requestUrl.hostname === "fixture.weaverse.dev") {
    assert.equal(requestUrl.pathname, "/api/public/project");
    compositionCalls.push(await outgoing.json());
    return Response.json({ page: authoredPage });
  }
  assert.equal(requestUrl.hostname, process.env.PUBLIC_STORE_DOMAIN);
  let { query, variables } = await outgoing.json();
  if (query.includes("SoundXSearchTitleIndex")) {
    indexCalls.push({ query, variables });
    let offset = variables.after ? Number(variables.after) : 0;
    let next = offset + 250;
    return Response.json({
      ...(fail === "index"
        ? { errors: [{ message: "fixture upstream error" }] }
        : {}),
      data: {
        products: {
          nodes: catalog
            .slice(offset, next)
            .map(({ id, title }) => ({ id, title })),
          pageInfo: {
            hasNextPage: next < catalog.length,
            endCursor:
              fail === "cursor" ? (variables.after ?? "250") : String(next),
          },
        },
      },
    });
  }
  calls.push({ query, variables });
  if (fail === "results")
    return Response.json({ errors: [{ message: "fixture upstream error" }] });
  let { predicate, after, filters, includeMetadata } = variables;
  assert.match(predicate, /^\(id:[1-9]\d*(?: OR id:[1-9]\d*)*\)$/);
  let ids = new Set(
    [...predicate.matchAll(/id:(\d+)/g)].map(
      ([, number]) => `gid://shopify/Product/${number}`,
    ),
  );
  let stock = filters.some(({ available }) => available === true);
  let matches = catalog.filter(
    ({ id, availableForSale }) =>
      ids.has(id) && (!stock || (!emptyFiltered && availableForSale)),
  );
  let count = fail === "missing-results" ? 0 : matches.length;
  let offset = after === "page/2+" ? 16 : 0;
  let products = matches.slice(offset, Math.min(count, offset + 16));
  if (invalidStock && products.length)
    products[0] = { ...products[0], availableForSale: false };
  return Response.json({
    data: {
      search: {
        totalCount: count,
        nodes: products,
        ...(includeMetadata ? { productFilters: facets } : {}),
        pageInfo: {
          hasNextPage: offset + 16 < count,
          endCursor: offset ? "last" : "page/2+",
        },
      },
      ...(includeMetadata
        ? { localization: { country: { currency: { isoCode: "USD" } } } }
        : {}),
    },
  });
};

async function render(query, initialThemeSettings) {
  let page = await SearchPage({ searchParams: Promise.resolve(query) });
  let stream = await renderToReadableStream(
    createElement(WeaverseRoot, { theme: initialThemeSettings }, page),
  );
  await stream.allReady;
  let html = await new Response(stream).text();
  assert.doesNotMatch(html, /<script\b|fixture-token|fixture upstream error/);
  return html;
}

let group = themeSchema.settings.find(
  ({ group }) => group === "Search Results",
);
assert.deepEqual(
  group.inputs[0].configs.options.map(({ value }) => value),
  ["design-default", "left", "center", "right"],
);

let blank = await render({ q: " " });
assert.match(blank, /Search by product name\./);
assert.deepEqual(
  [indexCalls.length, calls.length, compositionCalls.length],
  [0, 0, 1],
);
assert.match(blank, /<h1[^>]*>Search<\/h1>/);
assert.match(blank, /aria-current="page"[^>]*>Search<\/span>/);
assert.match(blank, /action="\/search" method="get"/i);
assert.match(blank, /type="submit" aria-label="Search"/);
assert.doesNotMatch(blank, /soundx-search-listing|<search[^>]*lg:block/);
assert.doesNotMatch(blank, /soundx-search-composition/);
assert.deepEqual(await readSearchResults(new URLSearchParams("q=%20")), {
  status: "idle",
});

let first = await render({
  q: "speaker",
  utm_source: "campaign",
  unwanted: "secret",
});
assert.equal(calls.length, 1);
assert.deepEqual(
  indexCalls.map(({ variables }) => variables.after),
  [undefined, "250", "500", "750", "1000"],
);
for (let { query, variables } of indexCalls) {
  assert.match(query, /products\(first: 250, after: \$after, sortKey: ID\)/);
  assert.match(query, /nodes \{ id title \}/);
  assert.doesNotMatch(
    query,
    /StorefrontCardProduct|trackingParameters|priceRange/,
  );
  assert.equal(variables.country, "US");
  assert.equal(variables.language, "EN");
}
assert.equal(compositionCalls.length, 2);
for (let { url, params } of compositionCalls) {
  assert.equal(new URL(url).pathname, "/search");
  assert.equal(new URL(url).search, "");
  assert.deepEqual(params, { type: "CUSTOM" });
}
assert.deepEqual(calls[0].variables, {
  predicate: `(${Array.from({ length: 32 }, (_, index) => `id:${index + 1}`).join(" OR ")})`,
  first: 16,
  filters: [],
  sortKey: "RELEVANCE",
  reverse: false,
  unavailableProducts: "LAST",
  includeMetadata: true,
  country: "US",
  language: "EN",
});
assert.match(calls[0].query, /types:\s*\[PRODUCT\]/);
assert.match(calls[0].query, /pageInfo\s*\{\s*hasNextPage endCursor/);
assert.match(calls[0].query, /productFilters:\s*\$filters/);
assert.doesNotMatch(calls[0].query, /predictiveSearch/);
assert.match(first, /32 results for “speaker”/);
assert.match(first, /Showing 16 of 32 products/);
assert.match(first, /href="\/"[^>]*>Home<\/a>/);
assert.match(first, /aria-current="page"[^>]*>Search results/);
assert.match(first, /action="\/search" method="get"/i);
assert.match(first, /name="q" value="speaker"/);
assert.match(
  first,
  /href="\/search\?q=speaker&amp;utm_source=campaign&amp;after=page%2F2%2B"/,
);
let searchCards = first.match(/<article\b.*?<\/article>/g);
for (let number of [1, 2, 3]) {
  let existingQuery = number === 1 ? "&amp;variant=1%2B2" : "";
  let hash = number === 1 ? "#specs" : "";
  let href = `/products/speaker-${number}?q=speaker${existingQuery}&amp;pr_seq=one%2Btwo&amp;pr_ref=a%26b&amp;pr_seq=three%2Ffour${hash}`;
  let links = searchCards[number - 1].match(/<a\b[^>]*>.*?<\/a>/g) ?? [];
  assert.equal(links.length, 2);
  for (let link of links) assert.ok(link.includes(`href="${href}"`));
  assert.match(links[0], /<img\b/);
  assert.match(links[1], /<h2\b[^>]*>Studio speaker [123]<\/h2>/);
}
assert.match(first, /Studio speaker 16/);
assert.doesNotMatch(
  first,
  /Studio speaker 17|shop\.example\/legacy|Unavailable|secret/,
);
assert.match(first, /Ready to ship/);
assert.match(first, /name="filter.v.price.gte"/);
assert.match(first, /Minimum price \(USD\)/);
assert.match(first, /name="filter.p.vendor"/);

let url =
  "https://soundx.example/api/main-collection/search?q=speaker&after=page%2F2%2B";
let response = await GET(new Request(url), {
  params: Promise.resolve({ listing: ["search"] }),
});
assert.equal(response.status, 200);
assert.equal(calls[1].variables.includeMetadata, false);
assert.equal(calls[1].variables.after, "page/2+");
assert.equal(calls[1].variables.predicate, calls[0].variables.predicate);
let slice = await response.json();
assert.equal(slice.products.length, 16);
assert.equal(slice.products[0].title, "Studio speaker 17");
assert.equal(slice.nextHref, undefined);
let reload = await render({ q: "speaker", after: "page/2+" });
assert.match(reload, /Studio speaker 17/);
assert.doesNotMatch(reload, /Studio speaker 1</);

for (let [sort, sortKey, reverse, availability] of [
  ["price-ascending", "PRICE", false, "SHOW"],
  ["price-descending", "PRICE", true, "SHOW"],
  ["relevance", "RELEVANCE", false, "LAST"],
  ["best-selling", "RELEVANCE", false, "LAST"],
  ["PRICE", "RELEVANCE", false, "LAST"],
  ["price-ascending&sort_by=price-descending", "RELEVANCE", false, "LAST"],
]) {
  let params = new URLSearchParams(
    `q=head&sort_by=${sort}&filter.v.availability=0`,
  );
  let result = await readSearchResults(params);
  let { variables } = calls.at(-1);
  assert.deepEqual(
    [
      variables.sortKey,
      variables.reverse,
      variables.unavailableProducts,
      variables.filters,
    ],
    [sortKey, reverse, availability, []],
  );
  assert.equal(result.totalCount, 10);
  assert.equal(
    result.products.filter(({ availableForSale }) => !availableForSale).length,
    1,
  );
  assert.equal(result.filters.groups[0].options.length, 1);
}
let selected = await readSearchResults(
  new URLSearchParams(
    "q=head&filter.v.availability=1&filter.v.option.Finish=Silver&before=ignored&sort_by=price-ascending&isDesignMode=true&weaverseIncarnation=1&after=opaque",
  ),
);
assert.deepEqual(calls.at(-1).variables.filters, [
  { available: true },
  { variantOption: { name: "Finish", value: "Silver" } },
]);
assert.equal(selected.totalCount, 9);
let selectedPredicate = `(${Array.from({ length: 10 }, (_, index) => `id:${101 + index}`).join(" OR ")})`;
assert.equal(calls.at(-1).variables.predicate, selectedPredicate);
let filteredAppend = await GET(
  new Request(
    "https://soundx.example/api/main-collection/search?q=Head&filter.v.availability=1&filter.v.option.Finish=Silver&sort_by=price-ascending&after=opaque",
  ),
  { params: Promise.resolve({ listing: ["search"] }) },
);
assert.equal(filteredAppend.status, 200);
assert.deepEqual(calls.at(-1).variables, {
  predicate: selectedPredicate,
  first: 16,
  after: "opaque",
  filters: [
    { available: true },
    { variantOption: { name: "Finish", value: "Silver" } },
  ],
  sortKey: "PRICE",
  reverse: false,
  unavailableProducts: "SHOW",
  includeMetadata: false,
  country: "US",
  language: "EN",
});
for (let href of [
  selected.filters.clearHref,
  ...selected.filters.chips.map(({ href }) => href),
  ...selected.sortOptions.map(({ href }) => href),
]) {
  let link = new URL(href, "https://soundx.example");
  assert.equal(link.searchParams.get("q"), "head");
  assert.equal(link.searchParams.get("isDesignMode"), "true");
  assert.equal(link.searchParams.get("weaverseIncarnation"), "1");
  assert.equal(link.searchParams.has("after"), false);
  assert.equal(link.searchParams.has("before"), false);
}
assert.match(
  await render({ q: "head", "filter.v.availability": "1" }),
  /Showing 9 of 9 products/,
);
invalidStock = true;
assert.equal(
  (
    await readSearchResults(
      new URLSearchParams("q=head&filter.v.availability=1"),
    )
  ).status,
  "error",
);
assert.match(await render({ q: "cap" }), /At least 1000 results for “cap”/);
assert.match(
  await render({ q: "cap" }),
  /Showing 16 of at least 1000 products/,
);
invalidStock = false;
let resultCalls = calls.length;
let empty = await render(
  { q: "no match" },
  { searchResultsHeadingAlignment: "left" },
);
assert.match(empty, /<h1[^>]*>Search<\/h1>/);
assert.match(empty, /role="status"[^>]*>.*No results found for “no match”\./s);
assert.match(empty, /Check the spelling or use a different word or phrase\./);
assert.match(empty, /name="q" value=""/);
assert.doesNotMatch(
  empty,
  /soundx-search-listing|data-alignment=|role="alert"/,
);
assert.equal(calls.length, resultCalls);
assert.match(
  await render({ q: "no match", after: "opaque" }),
  /soundx-search-listing/,
);
emptyFiltered = true;
let filtered = await render({ q: "Head", "filter.v.availability": "1" });
assert.match(filtered, /soundx-search-listing/);
assert.match(filtered, /No products match your filters/);
assert.match(filtered, /href="\/search\?q=Head"/);
assert.doesNotMatch(filtered, /No results found for|data-alignment=/);
assert.equal(calls.at(-1).variables.predicate, selectedPredicate);
emptyFiltered = false;

for (let [q, numbers] of [
  [
    "a",
    [
      ...Array.from({ length: 1042 }, (_, index) =>
        catalog[index].id.split("/").at(-1),
      ),
      "2001",
    ],
  ],
  ["VOYAGE", ["2001"]],
  ["  voyage  ", ["2001"]],
  ["oyag", ["2001"]],
  [' * "OR" ', ["2002"]],
]) {
  let result = await readSearchResults(new URLSearchParams({ q }));
  assert.equal(result.status, "ready");
  assert.equal(
    calls.at(-1).variables.predicate,
    `(${numbers.map((id) => `id:${id}`).join(" OR ")})`,
  );
  assert.equal(
    new URL(result.sourceHref, "https://soundx.example").searchParams.get("q"),
    q,
  );
  if (numbers[0] === "2002") {
    assert.equal(
      result.products[0].href,
      "/products/speaker-2002?q=+*+%22OR%22+&pr_seq=one%2Btwo&pr_ref=a%26b&pr_seq=three%2Ffour",
    );
  }
}
assert.match(
  await render({ q: "oyag" }),
  /1 result for “oyag”.*SOUNDX Voyage 45/s,
);
let literalNoMatch = calls.length;
assert.equal(
  (await readSearchResults(new URLSearchParams({ q: "VOY*" }))).totalCount,
  0,
);
assert.equal(calls.length, literalNoMatch);
for (let alignment of [
  "left",
  "center",
  "right",
  "design-default",
  "unknown",
]) {
  let html = await render(
    { q: "head" },
    { searchResultsHeadingAlignment: alignment },
  );
  let heading = html.match(/<h1\b[^>]*>/)?.[0];
  assert.ok(heading);
  assert.equal(
    heading.match(/data-alignment="([^"]+)"/)?.[1],
    ["design-default", "unknown"].includes(alignment) ? undefined : alignment,
  );
  assert.doesNotMatch(html.replace(heading, ""), /data-alignment=/);
  assert.doesNotMatch(html, /soundx-search-composition/);
}
let unsafeSearch = await render({ q: "<unsafe>" });
assert.match(unsafeSearch, /&lt;unsafe&gt;/);
assert.doesNotMatch(unsafeSearch, /<unsafe>/);

function searchPageItems() {
  return {
    id: "fixture-search-page",
    rootId: "fixture-search-root",
    // The tree order is deliberately different from the item array order.
    items: [
      {
        id: "fixture-search-root",
        type: "main",
        data: {},
        children: ["first", "hidden", "deleted", "second", "theme-probe"].map(
          (id) => ({
            id: `fixture-search-${id}`,
          }),
        ),
      },
      ...["second", "hidden", "first", "deleted"].flatMap((name) => [
        {
          id: `fixture-search-${name}`,
          type: "highlight",
          data: {
            layout: "benefit-cards",
            __hidden: name === "hidden",
            ...(name === "deleted" && { deletedAt: "2026-12-03T00:00:00Z" }),
          },
          children: [{ id: `fixture-search-${name}-benefit` }],
        },
        {
          id: `fixture-search-${name}-benefit`,
          type: "highlight-benefit",
          data: { heading: `Fixture benefit ${name}` },
        },
      ]),
      {
        id: "fixture-search-theme-probe",
        type: "search-fixture-probe",
        data: {},
      },
    ],
  };
}

function ThemeProbe() {
  let { searchResultsHeadingAlignment } = useThemeSettings();
  return createElement("output", {
    "data-fixture-alignment": searchResultsHeadingAlignment,
  });
}

createWeaverseNextClient({
  projectId: "fixture-project",
  components: [
    {
      schema: { type: "search-fixture-probe", title: "Fixture theme consumer" },
      default: ThemeProbe,
    },
  ],
});

let studioQuery = {
  isDesignMode: "true",
  weaverseVersion: "fixture",
  weaverseDraftItem: "fixture-item",
};
globalThis.window = { location: new URL("https://soundx.example/search") };
let submittedQuery = { q: "speaker" };
let emptyCanvas;
for (let q of [undefined, "head", "no match"]) {
  let shopCalls = calls.length;
  let pageCalls = compositionCalls.length;
  let html = await render({ ...studioQuery, q });
  assert.equal(calls.length - shopCalls, q === "head" ? 1 : 0);
  assert.equal(compositionCalls.length - pageCalls, 1);
  let runtime = window.__weaverse;
  assert.match(runtime.pageId, /^fallback_page_/);
  assert.match(html, /soundx-search-composition.*data-wv-type="main"/s);
  assert.equal(runtime.requestInfo.pathname, "/search");
  assert.equal(runtime.requestInfo.pageType, "CUSTOM");
  assert.equal(runtime.requestInfo.queries.q, undefined);
  if (emptyCanvas) assert.equal(runtime, emptyCanvas);
  else emptyCanvas = runtime;
  assert.equal(runtime.requestInfo.queries.weaverseVersion, "fixture");
  assert.equal(runtime.requestInfo.queries.weaverseDraftItem, undefined);
  assert.match(html, /name="isDesignMode" value="true"/);
  assert.match(html, /name="weaverseDraftItem" value="fixture-item"/);
  if (!q) {
    let form = html.match(/<form\b.*?<\/form>/s)?.[0];
    assert.ok(form);
    for (let [, name, value] of form.matchAll(
      /type="hidden" name="([^"]+)" value="([^"]*)"/g,
    )) {
      submittedQuery[name] = value;
    }
    assert.deepEqual(submittedQuery, { ...studioQuery, q: "speaker" });
  }
  let highlight = runtime.elementRegistry.get("highlight").schema;
  assert.notEqual(highlight.enabled, false);
  assert.equal(highlight.enabledOn?.pages, undefined);
  assert.ok(highlight.childTypes.includes("highlight-benefit"));
  assert.ok(
    highlight.presets.children.some(({ type }) => type === "highlight-benefit"),
  );
  assert.ok(runtime.elementRegistry.has("highlight-benefit"));
  assert.equal(
    runtime.elementRegistry.get("main-collection").schema.enabled({
      group: "body",
      page: { type: runtime.requestInfo.pageType },
    }),
    false,
  );
}

assert.equal(
  await loadWeaversePage({
    type: "CUSTOM",
    pathname: "/different-custom",
    searchParams: studioQuery,
  }),
  null,
);
authoredPage = { ...searchPageItems(), isFallback: true };
assert.doesNotMatch(await render({ q: "head" }), /soundx-search-composition/);

authoredPage = searchPageItems();
for (let q of [undefined, "speaker", "no match"]) {
  let html = await render({ q });
  assert.match(
    html,
    q === "speaker"
      ? /soundx-search-listing.*soundx-search-composition/s
      : q
        ? /No results found for.*soundx-search-composition/s
        : /Search by product name\..*soundx-search-composition/s,
  );
  assert.match(
    html,
    /data-wv-id="fixture-search-first".*Fixture benefit first.*data-wv-id="fixture-search-second".*Fixture benefit second/s,
  );
  assert.doesNotMatch(html, /Fixture benefit (hidden|deleted)/);
}
let firstResultPage = await SearchPage({
  searchParams: Promise.resolve(submittedQuery),
});
let studioBrowseHtml = await render(submittedQuery);
assert.match(
  studioBrowseHtml,
  /href="[^"]*q=speaker[^"]*isDesignMode=true[^"]*after=page/,
);
assert.match(
  studioBrowseHtml,
  /href="[^"]*q=speaker[^"]*isDesignMode=true[^"]*sort_by=/,
);
let filterForm = studioBrowseHtml.match(
  /<form[^>]*>[^<]*(?:(?!<\/form>).)*name="filter\.v\.availability"(?:(?!<\/form>).)*<\/form>/s,
)?.[0];
assert.ok(filterForm);
assert.match(filterForm, /name="q" value="speaker"/);
assert.match(filterForm, /name="isDesignMode" value="true"/);

let idlePage = await SearchPage({ searchParams: Promise.resolve(studioQuery) });
let { promise: nextQuery, resolve: showResults } = Promise.withResolvers();
function ResultsAfterStudioUpdate() {
  use(nextQuery);
  return firstResultPage;
}
let stream = await renderToReadableStream(
  createElement(
    WeaverseRoot,
    { theme: { searchResultsHeadingAlignment: "left" } },
    idlePage,
    createElement(
      Suspense,
      { fallback: "Waiting for results" },
      createElement(ResultsAfterStudioUpdate),
    ),
  ),
);
let idleRuntime = window.__weaverse;
let changes = [];
window.weaverseStudio = {
  init(runtime) {
    this.weaverse = runtime;
  },
};
assert.equal(bindWeaverseNextStudioRuntime(idleRuntime), true);
let store = window.weaverseStudio.weaverse.internal.themeSettingsStore;
let unsubscribe = store.subscribe(() =>
  changes.push(store.getSnapshot().searchResultsHeadingAlignment),
);
store.updateThemeSettings({ searchResultsHeadingAlignment: "right" });
showResults();
await stream.allReady;
let liveHtml = await new Response(stream).text();
assert.match(liveHtml, /data-fixture-alignment="left"/);
assert.match(liveHtml, /<h1[^>]*data-alignment="right"/);
assert.match(liveHtml, /data-fixture-alignment="right"/);
assert.equal(window.__weaverse, idleRuntime);
assert.equal(bindWeaverseNextStudioRuntime(window.__weaverse), true);
assert.equal(window.weaverseStudio.weaverse.internal.themeSettingsStore, store);
assert.deepEqual(changes, ["right"]);
unsubscribe();
delete globalThis.window;
authoredPage = undefined;

for (let failure of ["cursor", "index", "missing-results", "results"]) {
  fail = failure;
  let resultCalls = calls.length;
  let html = await render({ q: "speaker" });
  assert.match(html, /role="alert"[^>]*>Search is temporarily unavailable/);
  assert.doesNotMatch(html, /No results found for/);
  assert.equal(
    calls.length - resultCalls,
    ["missing-results", "results"].includes(failure) ? 1 : 0,
  );
}
assert.equal(
  (
    await GET(new Request(url), {
      params: Promise.resolve({ listing: ["search"] }),
    })
  ).status,
  502,
);

fail = undefined;

// Render the presentation against the same slice in each pagination state.
let feedbackSlice = await readSearchResults(
  new URLSearchParams({ q: "speaker" }),
);
assert.equal(feedbackSlice.status, "ready");
assert.ok(feedbackSlice.nextHref);
async function renderPaginationFeedback(
  { loading, error },
  data = feedbackSlice,
) {
  let grid = createElement(
    MAIN_COLLECTION_CONTEXT.Provider,
    { value: data },
    createElement(
      PAGINATION_CONTEXT.Provider,
      { value: { loading, error } },
      createElement(ProductGrid),
    ),
  );
  let stream = await renderToReadableStream(
    createElement(WeaverseRoot, {}, grid),
  );
  return new Response(stream).text();
}
let failedPage = await renderPaginationFeedback({
  loading: false,
  error: true,
});
assert.match(failedPage, /Studio speaker 16/);
assert.match(
  failedPage,
  /<a[^>]*data-load-more=""[^>]*aria-label="Load More"[^>]*href="[^"]*after=[^"]+"[^>]*>.*?<\/a><p role="alert" data-search-load-more-error=""[^>]*>Could not load more products\. Try again\.<\/p>/s,
);
assert.equal([...failedPage.matchAll(/role="alert"/g)].length, 1);
let retryingPage = await renderPaginationFeedback({
  loading: true,
  error: false,
});
assert.match(retryingPage, /Studio speaker 16/);
assert.match(
  retryingPage,
  /data-load-more=""[^>]*aria-disabled="true"[^>]*aria-label="Load More"/,
);
assert.match(
  retryingPage,
  /<span role="status" class="sr-only">Loading…<\/span>/,
);
assert.doesNotMatch(retryingPage, /role="alert"/);

let recoveredPage = await renderPaginationFeedback(
  { loading: false, error: false },
  {
    ...feedbackSlice,
    nextHref: slice.nextHref,
    products: [...feedbackSlice.products, ...slice.products],
  },
);
assert.match(recoveredPage, /Studio speaker 16.*Studio speaker 17/s);
assert.doesNotMatch(recoveredPage, /role="alert"|data-load-more/);
