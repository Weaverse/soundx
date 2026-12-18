import { mock } from "bun:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { prerender } from "react-dom/static";

mock.module("server-only", () => ({}));
mock.module("next/server", () => ({ connection: async () => {} }));
mock.module("next/headers", () => ({
  headers: async () => new Headers({ host: "shop.example" }),
}));
let navigation = await import("next/navigation");
mock.module("next/navigation", () => ({
  ...navigation,
  useRouter: () => ({}),
}));

let collection = {
  handle: "speakers",
  title: "Speakers",
  description: "Home audio",
  image: null,
  products: {
    nodes: [
      {
        id: "speaker",
        title: "Test speaker",
        vendor: "SoundX",
        availableForSale: true,
        priceRange: {
          minVariantPrice: { amount: "29.99", currencyCode: "USD" },
        },
        options: [],
        variants: { nodes: [] },
        images: { nodes: [] },
      },
    ],
  },
};
let nodes = [
  { id: "1", handle: "headphones", title: "Headphones", image: null },
  { id: "2", handle: "speakers", title: "Speakers", image: null },
  { id: "3", handle: "accessories", title: "Accessories", image: null },
];
function directoryResponse(tiles) {
  return {
    data: {
      collections: {
        nodes: tiles,
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    },
  };
}
let directoryResult = directoryResponse(nodes);
let directoryCalls = 0;
mock.module("../../src/lib/storefront/shopify/client.ts", () => ({
  createShopifyReadClient: () => ({
    graphql: async (query, { variables }) => {
      if (query.includes("query CollectionProducts")) {
        assert.deepEqual(variables, {
          first: 16,
          handle: "incoming-handle",
          includePriceBounds: false,
          includeFilterKeys: true,
          includeProductCursors: false,
        });
        return { data: { collection } };
      }
      if (query.includes("query CollectionCountPage")) {
        return {
          data: {
            collection: {
              products: {
                nodes: [{ id: "speaker" }],
                pageInfo: { hasNextPage: false, endCursor: null },
              },
            },
          },
        };
      }

      assert.match(query, /query CollectionDirectory/);
      assert.deepEqual(variables, { first: 250 });
      directoryCalls += 1;
      if (directoryResult instanceof Error) throw directoryResult;
      return directoryResult;
    },
  }),
}));

let projectId = "test-collection-navigation";
process.env.WEAVERSE_PROJECT_ID = projectId;
process.env.WEAVERSE_HOST = "https://weaverse.example";
let page;
globalThis.fetch = async (input) => {
  assert.match(String(input), /\/api\/public\/project$/);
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
let { schema } = await import(
  "../../src/sections/collection-navigation/schema.ts"
);

function render(element) {
  return renderToStaticMarkup(
    createElement(WeaverseNextRootProvider, { themeSchema }, element),
  );
}

async function renderCollection(query) {
  let element = await route(query);
  let { prelude } = await prerender(
    createElement(WeaverseNextRootProvider, { themeSchema }, element),
  );
  return new Response(prelude).text();
}

async function route(query = {}) {
  directoryCalls = 0;
  let shell = CollectionPage({
    params: Promise.resolve({ handle: "incoming-handle" }),
    searchParams: Promise.resolve(query),
  });
  let child = shell.props.children;
  return child.type(child.props);
}

let section = {
  id: "collection-links",
  type: schema.type,
  data: { contentWidth: "full-width", verticalPadding: "large" },
};
let hero = { id: "hero", type: "collection-hero", data: {} };
let grid = { id: "grid", type: "main-collection--product-grid" };
let mainCollection = {
  id: "main-collection",
  type: "main-collection",
  children: [{ id: grid.id }],
};

function compose(items, children = items) {
  page = {
    id: "default-collection",
    rootId: "root",
    items: [
      {
        id: "root",
        type: "main",
        children: [...children, mainCollection].map(({ id }) => ({ id })),
      },
      ...items,
      mainCollection,
      grid,
    ],
  };
}

function assertCollectionContent(html) {
  assert.match(html, /data-collection-hero-title=""/);
  assert.match(
    html,
    /data-wv-id="grid" data-wv-type="main-collection--product-grid"/,
  );
  assert.match(html, />Test speaker</);
}

compose([hero, section]);
let html = await renderCollection();
assert.equal(directoryCalls, 1);
assertCollectionContent(html);
assert.match(
  html,
  /data-wv-id="hero".*<nav[^>]*data-wv-id="collection-links" data-wv-type="collection-navigation"[^>]*data-content-width="full-width" data-vertical-padding="large".*>Test speaker</,
);
assert.deepEqual(
  [...html.matchAll(/<a[^>]*href="\/collections\/([^"]+)"[^>]*>/g)].map(
    ([tag, handle]) => [handle, tag.includes('aria-current="page"')],
  ),
  [
    ["headphones", false],
    ["speakers", true],
    ["accessories", false],
  ],
);

let panels = [
  ...html.matchAll(
    /<ul class="soundx-collection-navigation__panel"[^>]*>(.*?)<\/ul>/g,
  ),
];
assert.deepEqual(
  panels.map(([, panel]) =>
    [...panel.matchAll(/href="\/collections\/([^"]+)"/g)].map(
      ([, handle]) => handle,
    ),
  ),
  [["headphones", "speakers"], ["accessories"]],
);
assert.match(html, /<button[^>]*data-direction="previous" hidden=""/);
assert.match(html, /<button[^>]*data-direction="next" aria-controls=/);

compose([hero, { ...section, data: { ...section.data, visibleMobile: 3 } }]);
html = await renderCollection();
assert.equal(
  [...html.matchAll(/class="soundx-collection-navigation__panel"/g)].length,
  1,
);
assert.match(html, /<button[^>]*data-direction="previous" hidden=""/);
assert.match(html, /<button[^>]*data-direction="next" hidden=""/);

for (let items of [[hero], [hero, { ...section, __hidden: true }]]) {
  compose(items);
  html = await renderCollection();
  assert.equal(directoryCalls, 0);
  assert.doesNotMatch(html, /data-wv-type="collection-navigation"/);
  assertCollectionContent(html);
}
compose([section, hero], [hero]);
html = await renderCollection();
assert.equal(directoryCalls, 0);
assert.doesNotMatch(html, /data-wv-type="collection-navigation"/);
let design = await route({ isDesignMode: "true" });
assert.equal(directoryCalls, 1);
assert.deepEqual(design.props.children.props.directory.tiles, nodes);
assert.doesNotMatch(render(design), /data-wv-type="collection-navigation"/);

compose([section, hero]);
for (let [result, message] of [
  [directoryResponse([]), "No collections available."],
  [new Error("private failure detail"), "Could not load collections."],
  [
    { errors: [{ message: "private failure detail" }] },
    "Could not load collections.",
  ],
]) {
  directoryResult = result;
  html = await renderCollection();
  assert.equal(directoryCalls, 1);
  assert.doesNotMatch(html, /data-wv-type="collection-navigation"/);
  assertCollectionContent(html);

  html = await renderCollection({ isDesignMode: "true" });
  assert.equal(directoryCalls, 1);
  assert.match(html, /<nav[^>]*data-wv-id="collection-links"/);
  assert.ok(html.includes(message));
  assert.doesNotMatch(html, /private failure detail|aria-current="page"/);
  assertCollectionContent(html);
}

assert.equal(schema.title, "Collection Navigation");
assert.equal(schema.limit, 1);
assert.equal(schema.childTypes, undefined);
let availability = { group: "body", page: { type: "COLLECTION" } };
assert.equal(schema.enabled(availability), true);
assert.equal(schema.enabled({ ...availability, group: "header" }), false);
assert.equal(
  schema.enabled({ ...availability, page: { type: "COLLECTION_LIST" } }),
  false,
);
assert.deepEqual(
  schema.settings.map(({ group, inputs }) => [
    group,
    inputs.map(({ name, defaultValue }) => [name, defaultValue]),
  ]),
  [
    [
      "Layout",
      [
        ["contentWidth", "fixed"],
        ["verticalPadding", "design-default"],
        ["visibleDesktop", 6],
        ["visibleTablet", 4],
        ["visibleMobile", 2],
      ],
    ],
  ],
);

let previewQuery = { isPreviewMode: "true", sectionType: schema.type };
let previewClient = createWeaverseNextServerClient({
  projectId,
  components: WEAVERSE_SERVER_COMPONENTS,
  requestContext: {
    pathname: "/",
    pageType: "INDEX",
    searchParams: new URLSearchParams(previewQuery),
  },
});
let preview = await previewClient.loadPage({ type: "INDEX" });
let previewItem = preview.page.items.find(({ type }) => type === schema.type);
assert.ok(previewItem);
assert.deepEqual(previewItem.data, schema.presets);
assert.deepEqual(previewItem.children, []);
html = render(createElement(WeaversePage, { data: preview, projectId }));
assert.ok(html.includes(`data-wv-id="${previewItem.id}"`));
assert.match(html, /Collection navigation is available on collection pages/);
assert.doesNotMatch(html, /href="\/collections\/|<button\b/);

directoryResult = directoryResponse([]);
html = await renderCollection(previewQuery);
assert.equal(directoryCalls, 1);
assert.match(html, /<nav[^>]*data-wv-type="collection-navigation"/);
assert.match(html, /No collections available/);

html = await renderCollection({ ...previewQuery, sectionType: hero.type });
assert.equal(directoryCalls, 0);
assert.doesNotMatch(html, /data-wv-type="collection-navigation"/);

let { topCollectionSchema } = await import(
  "../../src/sections/top-collection/schema.ts"
);
let { loadNavigationDirectory } = await import(
  "../../src/lib/weaverse/server.ts"
);
let topClient = createWeaverseNextServerClient({
  projectId,
  components: WEAVERSE_SERVER_COMPONENTS,
  requestContext: {
    pathname: "/products/demo",
    pageType: "PRODUCT",
    handle: "demo",
    searchParams: new URLSearchParams({
      isPreviewMode: "true",
      sectionType: topCollectionSchema.type,
    }),
  },
});
let topPage = await topClient.loadPage({ type: "PRODUCT", handle: "demo" });
let topSection = topPage.page.items.find(
  ({ type }) => type === topCollectionSchema.type,
);
assert.ok(topSection);
assert.equal(topSection.data.heading, "Top collections");
directoryResult = directoryResponse(nodes);
directoryCalls = 0;
let directory = await loadNavigationDirectory(
  topPage,
  topCollectionSchema.type,
);
assert.equal(directoryCalls, 1);
assert.equal(directory.tiles.length, 3);
let renderTop = () =>
  render(createElement(WeaversePage, { data: topPage, projectId, directory }));
assert.match(renderTop(), /<h2[^>]*>Top collections<\/h2>/);
assert.match(renderTop(), /href="\/collections\/headphones"/);
assert.ok(renderTop().includes(`data-wv-id="${topSection.id}"`));
topSection.data = {
  ...topSection.data,
  heading: "Explore SoundX",
  headingLevel: "h3",
};
assert.match(renderTop(), /<h3[^>]*>Explore SoundX<\/h3>/);
topSection.data.heading = "";
assert.doesNotMatch(renderTop(), /<h[1-6]\b/);
assert.match(renderTop(), /href="\/collections\/speakers"/);

topPage.configs = {
  ...topPage.configs,
  isPreviewMode: false,
  isDesignMode: false,
};
topSection.data.__hidden = true;
assert.equal(
  await loadNavigationDirectory(topPage, topCollectionSchema.type),
  undefined,
);
assert.equal(directoryCalls, 1);
assert.doesNotMatch(renderTop(), /data-wv-type="top-collection"/);
delete topSection.data.__hidden;
topSection.deletedAt = "2026-12-07T00:00:00.000Z";
assert.equal(
  await loadNavigationDirectory(topPage, topCollectionSchema.type),
  undefined,
);
assert.equal(directoryCalls, 1);
