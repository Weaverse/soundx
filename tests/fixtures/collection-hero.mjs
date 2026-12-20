import { mock } from "bun:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";

mock.module("server-only", () => ({}));
let connected = false;
mock.module("next/server", () => ({
  connection: async () => {
    connected = true;
  },
}));
mock.module("next/headers", () => ({
  headers: async () => {
    assert.ok(connected);
    return new Headers({ host: "shop.example" });
  },
}));
let navigation = await import("next/navigation");
mock.module("next/navigation", () => ({
  ...navigation,
  useRouter: () => ({}),
  notFound: () => {
    throw new Error("TEST_NOT_FOUND");
  },
}));

let product = {
  id: "speaker",
  title: "Test speaker",
  vendor: "SoundX",
  availableForSale: true,
  priceRange: { minVariantPrice: { amount: "29.99", currencyCode: "USD" } },
  options: [],
  variants: { nodes: [] },
  images: { nodes: [] },
};
let collections = {
  speakers: {
    handle: "speakers",
    title: "Speakers",
    description: "For rooms large and small.",
    image: {
      url: "https://cdn.shopify.com/speakers.jpg?v=1",
      altText: "  A speaker on a shelf  ",
      width: 1500,
      height: 500,
    },
    products: { nodes: [product] },
  },
  headphones: {
    handle: "headphones",
    title: "Headphones",
    description: "",
    image: null,
    products: { nodes: [] },
  },
};
let shopifyCalls = [];
let directoryRead;
mock.module("../../src/lib/storefront/shopify/client.ts", () => ({
  createShopifyReadClient: () => ({
    graphql: async (query, { variables }) => {
      assert.ok(connected);
      if (query.includes("query CollectionDirectory")) return directoryRead;
      shopifyCalls.push(variables);
      return { data: { collection: collections[variables.handle] ?? null } };
    },
  }),
}));

let projectId = "test-collection-hero";
process.env.WEAVERSE_PROJECT_ID = projectId;
process.env.WEAVERSE_HOST = "https://weaverse.example";
let page;
let requests = [];
globalThis.fetch = async (input, init) => {
  assert.match(String(input), /\/api\/public\/project$/);
  requests.push(JSON.parse(init.body));
  return Response.json({ page });
};

let { WeaverseNextRootProvider } = await import("@weaverse/hydrogen/next");
let { createWeaverseNextServerClient } = await import(
  "@weaverse/hydrogen/next/server"
);
let { WEAVERSE_SERVER_COMPONENTS } = await import(
  "../../src/lib/weaverse/server-components.ts"
);
let { themeSchema } = await import("../../src/lib/weaverse/theme-schema.ts");
let { WeaversePage } = await import("../../src/lib/weaverse/page.tsx");
let { default: CollectionPage } = await import(
  "../../src/app/collections/[handle]/page.tsx"
);
let { schema } = await import("../../src/sections/collection-hero/schema.ts");

function render(element) {
  return renderToStaticMarkup(
    createElement(WeaverseNextRootProvider, { themeSchema }, element),
  );
}

function route(handle, query = {}) {
  connected = false;
  shopifyCalls.length = 0;
  let shell = CollectionPage({
    params: Promise.resolve({ handle }),
    searchParams: Promise.resolve(query),
  });
  let child = shell.props.children;
  return child.type(child.props);
}

let item = { id: "hero", type: schema.type, data: { label: "Audio" } };
let root = {
  id: "root",
  type: "main",
  children: [{ id: item.id }, { id: "other" }],
};
let other = {
  id: "other",
  type: "text-block",
  data: { text: "Other content" },
};
function compose(hero = item, main = root) {
  page = {
    id: "default-collection",
    rootId: root.id,
    items: [main, hero, other],
  };
}

compose();
let first = await route("speakers", { filter: ["one", "two"] });
let html = render(first);
assert.deepEqual(shopifyCalls, [
  {
    handle: "speakers",
    first: 16,
    includePriceBounds: false,
    includeFilterKeys: true,
    includeProductCursors: false,
  },
]);
assert.deepEqual(requests.at(-1).params, {
  type: "COLLECTION",
  handle: "speakers",
});
assert.match(requests.at(-1).url, /\/collections\/speakers/);
let firstData = first.props.children.props.data;
assert.equal(firstData.configs.requestInfo.pathname, "/collections/speakers");
assert.equal(firstData.configs.requestInfo.search, "?filter=one&filter=two");
assert.match(html, /data-wv-id="hero" data-wv-type="collection-hero"/);
assert.match(html, /data-wv-id="other"/);
assert.match(html, /text-heading-h4 min-\[1024px\]:text-heading-h3/);
assert.match(html, />Audio<.*>Speakers<.*>For rooms large and small\.</);
assert.match(html, /speakers\.jpg\?v=1&amp;width=1480/);
assert.match(
  html,
  /<img[^>]*srcSet="[^"]*speakers\.jpg\?v=1&amp;width=640 640w[^"]*width=1500 1500w"/i,
);
assert.match(html, /<img[^>]*fetchPriority="high"/i);
assert.match(html, /alt="A speaker on a shelf"/);
assert.match(
  html,
  /<img[^>]*object-cover[^>]*style="object-position:center center"/,
);
assert.match(html, /<section[^>]*data-content-width="design-default"/);
assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
assert.doesNotMatch(html, /data-collection-fallback-heading|>Test speaker</);

let override = {
  url: "https://cdn.shopify.com/override.jpg",
  altText: "Override photo",
  focalPoint: { x: 0.2, y: 0.75 },
};
compose({
  ...item,
  data: {
    label: "",
    catalogHeading: "Shop the catalog",
    catalogDescription: "Catalog-only copy",
    headingLevel: "h6",
    image: override,
    imagePosition: "top left",
    contentWidth: "full-width",
    contentPosition: "right",
    roundedCorners: false,
    cornerRadius: 17,
  },
});
html = render(await route("headphones"));
assert.deepEqual(shopifyCalls, [
  {
    handle: "headphones",
    first: 16,
    includePriceBounds: false,
    includeFilterKeys: true,
    includeProductCursors: false,
  },
]);
assert.equal(requests.at(-1).params.handle, "headphones");
assert.match(
  html,
  /<section[^>]*data-wv-id="hero"[^>]*data-content-width="full-width"/,
);
assert.match(
  html,
  /sizes="\(min-width: 1024px\) calc\(100vw - 64px\), calc\(100vw - 48px\)"/i,
);
assert.match(html, /data-content-position="right" style="border-radius:0"/);
assert.match(
  html,
  /<img[^>]*object-cover[^>]*style="object-position:top left"[^>]*override\.jpg/,
);
assert.match(
  html,
  /<h6 class="font-heading text-heading-h6"[^>]*>Headphones<\/h6>/,
);
assert.doesNotMatch(
  html,
  /text-heading-title|text-ui-base-medium|data-collection-fallback-heading|<h1\b/,
);

html = render(await route("speakers"));
assert.match(
  html,
  /<img[^>]*style="object-position:top left"[^>]*override\.jpg/,
);
assert.doesNotMatch(html, /speakers\.jpg/);
assert.match(html, />Speakers<.*>For rooms large and small\.</);
assert.doesNotMatch(html, /Shop the catalog|Catalog-only copy/);
assert.equal([...html.matchAll(/<img\b/g)].length, 1);

page.items[1].data = {
  ...page.items[1].data,
  roundedCorners: true,
  image: null,
  imagePosition: "bottom right",
  contentWidth: "fixed",
};
html = render(await route("headphones"));
assert.match(html, /border-radius:17px/);
assert.doesNotMatch(html, /<img\b|override\.jpg/);
html = render(await route("speakers"));
assert.match(
  html,
  /<section[^>]*data-wv-id="hero"[^>]*data-content-width="fixed"/,
);
assert.match(html, /data-content-position="right"/);
assert.match(
  html,
  /sizes="\(min-width: 1024px\) min\(calc\(100vw - 80px\), 1320px\),[^"]+1360px\)"/i,
);
assert.match(
  html,
  /<img[^>]*object-cover[^>]*style="object-position:bottom right"[^>]*speakers\.jpg/,
);
assert.equal([...html.matchAll(/<img\b/g)].length, 1);

for (let [hero, main] of [
  [{ ...item, __hidden: true }, root],
  [{ ...item, data: { __hidden: true } }, root],
  [item, { ...root, children: [{ id: "other" }] }],
  [item, { ...root, children: [{ id: "unknown" }] }],
  [item, { ...root, children: [] }],
]) {
  compose(hero, main);
  html = render(await route("speakers"));
  assert.doesNotMatch(
    html,
    /data-wv-type="collection-hero"|data-collection-fallback-heading|speakers\.jpg|>Test speaker</,
  );
}

compose({
  ...item,
  data: { image: { url: "https://example.com/photo.jpg?width=450" } },
});
html = render(await route("speakers"));
let thirdPartyImage = html.match(/<img[^>]*photo\.jpg[^>]*>/)?.[0];
assert.match(
  thirdPartyImage ?? "",
  /src="https:\/\/example\.com\/photo\.jpg\?width=450"/,
);
assert.doesNotMatch(thirdPartyImage ?? "", /srcset=|sizes=/i);

compose(item, { id: root.id, type: "main", childIds: [item.id] });
html = render(await route("speakers"));
assert.match(html, /data-wv-type="collection-hero"/);
assert.doesNotMatch(html, /data-collection-fallback-heading/);

compose();
html = render(await route("speakers", { isDesignMode: "true" }));
assert.match(html, /data-collection-design=""/);
assert.match(html, /data-collection-hero-title=""/);
assert.doesNotMatch(html, /data-collection-fallback-heading/);

let navItem = { id: "navigation", type: "collection-navigation", data: {} };
compose(item, { ...root, children: [{ id: item.id }, { id: navItem.id }] });
page.items.push(navItem);
let resolveDirectory;
directoryRead = new Promise((resolve) => {
  resolveDirectory = resolve;
});
let stream = await renderToReadableStream(
  createElement(
    WeaverseNextRootProvider,
    { themeSchema },
    await route("speakers"),
  ),
  { signal: AbortSignal.timeout(3000) },
);
let reader = stream.pipeThrough(new TextDecoderStream()).getReader();
let earlyHtml = "";
while (!earlyHtml.includes('data-wv-type="collection-hero"')) {
  let { done, value } = await reader.read();
  assert.equal(done, false);
  earlyHtml += value;
}
let heroPreloads = [
  ...earlyHtml.matchAll(/<link[^>]*rel="preload"[^>]*speakers\.jpg[^>]*>/gi),
];
assert.equal(heroPreloads.length, 1);
assert.match(heroPreloads[0][0], /imagesrcset="[^"]*width=640 640w/i);
assert.doesNotMatch(earlyHtml, /data-wv-type="collection-navigation"/);
resolveDirectory({
  data: {
    collections: {
      nodes: [
        { id: "speakers", handle: "speakers", title: "Speaker rail tile" },
      ],
      pageInfo: { hasNextPage: false },
    },
  },
});
let lateHtml = "";
while (true) {
  let { done, value } = await reader.read();
  if (done) break;
  lateHtml += value;
}
assert.match(lateHtml, /data-wv-type="collection-navigation"/);
assert.match(lateHtml, /Speaker rail tile/);
assert.doesNotMatch(lateHtml, /<link[^>]*rel="preload"[^>]*speakers\.jpg/i);

delete process.env.WEAVERSE_PROJECT_ID;
let requestCount = requests.length;
await assert.rejects(route("speakers"), /TEST_NOT_FOUND/);
assert.equal(requests.length, requestCount);

let settings = schema.settings.flatMap(({ inputs }) => inputs);
assert.deepEqual(
  settings.map(({ name }) => name),
  [
    "label",
    "catalogHeading",
    "catalogDescription",
    "headingLevel",
    "image",
    "imagePosition",
    "contentWidth",
    "contentPosition",
    "roundedCorners",
    "cornerRadius",
  ],
);
assert.equal(schema.presets.label, "New in");
assert.equal(schema.presets.catalogHeading, "All products");
assert.equal(schema.presets.catalogDescription, "");
assert.equal(schema.presets.contentWidth, "design-default");
assert.equal(schema.presets.imagePosition, "center center");
let width = schema.settings
  .find(({ group }) => group === "Layout")
  .inputs.find(({ name }) => name === "contentWidth");
assert.equal(width.type, "select");
assert.equal(width.defaultValue, "design-default");
assert.deepEqual(width.configs.options, [
  { label: "Design default", value: "design-default" },
  { label: "Fixed", value: "fixed" },
  { label: "Full width", value: "full-width" },
]);
let position = settings.find(({ name }) => name === "imagePosition");
assert.equal(position.type, "position");
assert.equal(position.defaultValue, "center center");
assert.equal(position.condition, undefined);
assert.equal(settings.find(({ type }) => type === "image").label, "Hero image");
let radius = settings.find(({ name }) => name === "cornerRadius");
assert.equal(radius.defaultValue, 8);
assert.deepEqual(radius.configs, { min: 0, max: 40, step: 1, unit: "px" });
assert.equal(radius.condition({ roundedCorners: false }), false);
assert.equal(radius.condition({ roundedCorners: true }), true);
assert.match(
  settings.find(({ type }) => type === "image").helpText,
  /every collection/,
);
assert.equal(schema.limit, 1);
assert.equal(schema.childTypes, undefined);
assert.equal(
  schema.enabled({ group: "body", page: { type: "COLLECTION" } }),
  true,
);
assert.equal(
  schema.enabled({ group: "header", page: { type: "COLLECTION" } }),
  false,
);
assert.equal(
  schema.enabled({ group: "body", page: { type: "COLLECTION_LIST" } }),
  false,
);

let previewClient = createWeaverseNextServerClient({
  projectId,
  components: WEAVERSE_SERVER_COMPONENTS,
  requestContext: {
    pageType: "INDEX",
    pathname: "/",
    searchParams: new URLSearchParams({
      isPreviewMode: "true",
      sectionType: schema.type,
    }),
  },
});
let preview = await previewClient.loadPage({ type: "INDEX" });
let previewItem = preview.page.items.find(({ type }) => type === schema.type);
assert.deepEqual(previewItem.data, schema.presets);
assert.deepEqual(previewItem.children, []);
html = render(createElement(WeaversePage, { data: preview, projectId }));
assert.ok(html.includes(`data-wv-id="${previewItem.id}"`));
assert.match(html, /<section[^>]*data-content-width="design-default"/);
assert.match(
  html,
  /The collection title and description appear on collection pages/,
);
assert.doesNotMatch(html, /All products|<h1\b|<img\b/);
