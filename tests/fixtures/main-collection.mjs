import { mock } from "bun:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { prerender } from "react-dom/static";

mock.module("server-only", () => ({}));
mock.module("next/cache", () => ({ cacheLife() {} }));
let connected = false;
mock.module("next/server", () => ({
  connection: async () => {
    connected = true;
  },
}));
mock.module("next/headers", () => ({
  headers: async () => new Headers({ host: "shop.example" }),
}));
let navigation = await import("next/navigation");
mock.module("next/navigation", () => ({
  ...navigation,
  useRouter: () => ({}),
  notFound: () => {
    throw new Error("TEST_NOT_FOUND");
  },
}));

let price = { amount: "29.99", currencyCode: "USD" };
let image = { url: "https://cdn.shopify.com/speaker-black-angle-01.jpg" };
let variant = {
  id: "gid://shopify/ProductVariant/1",
  availableForSale: true,
  quantityAvailable: 2,
  selectedOptions: [{ name: "Color", value: "Black" }],
  image,
  price,
  compareAtPrice: { amount: "39.99", currencyCode: "USD" },
};
let first = {
  id: "gid://shopify/Product/11",
  handle: "first-speaker",
  title: "First speaker",
  vendor: "SoundX",
  onlineStoreUrl: "https://shop.example/old-product?variant=1%2B2#details",
  availableForSale: true,
  featuredImage: image,
  images: { nodes: [image] },
  options: [
    {
      name: "Color",
      optionValues: [
        {
          name: "Black",
          swatch: { color: "#000000" },
          firstSelectableVariant: variant,
        },
      ],
    },
  ],
  variants: { nodes: [variant] },
  rating: { value: '{"value":"4.5","scale_max":"5"}' },
  ratingCount: { value: "3" },
  priceRange: { minVariantPrice: price },
};
let second = {
  ...first,
  id: "gid://shopify/Product/22",
  handle: "second-speaker",
  title: "Second speaker",
  onlineStoreUrl: "javascript:invalid",
  availableForSale: false,
  featuredImage: null,
  options: [],
  variants: { nodes: [] },
  images: { nodes: [] },
  rating: null,
};
let productPage = {
  nodes: [first, second],
  pageInfo: { hasNextPage: true },
};
let collection = {
  handle: "speakers",
  title: "Speakers",
  description: "",
  image: null,
  products: productPage,
};
let result = { data: { collection } };
let paginatedAvailability = false;
let stockScan;
let emptyFilteredPage = false;
let priceBoundsResponse;
let priceBoundsError;
let calls = [];
let directoryCalls = [];
let technicalConfig;
let directoryFailure = false;
let directoryNodes = [
  { id: "speakers", handle: "speakers", title: "Speakers", image: null },
  { id: "headphones", handle: "headphones", title: "Headphones", image: null },
];
process.env.PUBLIC_STORE_DOMAIN = "soundx-fixture.myshopify.com";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "fixture-only";
let countCalls = [];
let countResponse;
let localeCalls = [];
let catalogFacetResponse;
let catalogMatchResponse;
let catalogFacetCalls = [];
let catalogMatchCalls = [];
mock.module("../../src/lib/storefront/shopify/client.ts", () => ({
  createShopifyReadClient: (_request, locale) => ({
    graphql: async (query, { variables } = {}) => {
      assert.ok(connected);
      if (query.includes("query StorefrontLocalization")) {
        let us = {
          isoCode: "US",
          currency: { isoCode: "USD" },
          availableLanguages: [{ isoCode: "EN" }],
        };
        return {
          data: {
            localization: {
              country: us,
              language: { isoCode: "EN" },
              availableCountries: [
                us,
                {
                  isoCode: "CA",
                  currency: { isoCode: "CAD" },
                  availableLanguages: [{ isoCode: "EN" }, { isoCode: "FR" }],
                },
              ],
            },
          },
        };
      }
      if (locale?.country === "CA") {
        assert.equal(locale.language, "FR");
        assert.match(
          query,
          /@inContext\(country: \$country, language: \$language\)/,
        );
        localeCalls.push(query.match(/\bquery (\w+)/)[1]);
      }
      if (query.includes("query CatalogFacets")) {
        assert.match(query, /query: "\*", types: \[PRODUCT\]/);
        catalogFacetCalls.push(variables);
        return (
          catalogFacetResponse?.(variables) ?? {
            errors: [{ message: "No facets" }],
          }
        );
      }
      if (query.includes("query CatalogMatches")) {
        assert.match(
          query,
          /first: 250, after: \$after, query: "\*", types: \[PRODUCT\], productFilters: \$filters/,
        );
        catalogMatchCalls.push(variables);
        return (
          catalogMatchResponse?.(variables) ?? {
            errors: [{ message: "No matches response" }],
          }
        );
      }
      if (
        query.includes("query CollectionCountPage") ||
        query.includes("query CatalogCountPage")
      ) {
        assert.match(query, /products\(first: 250,/);
        assert.doesNotMatch(query, /StorefrontCardProduct|sortKey|totalCount/);
        countCalls.push(variables);
        return (
          countResponse?.(variables) ?? {
            errors: [{ message: "Count unavailable" }],
          }
        );
      }
      if (query.includes("query CollectionDirectory")) {
        directoryCalls.push(variables);
        if (directoryFailure) throw new Error("Private directory error");
        return {
          data: {
            collections: {
              nodes: directoryNodes,
              pageInfo: { hasNextPage: false },
            },
          },
        };
      }
      if (query.includes("query CollectionFilterKeys")) {
        assert.match(
          query,
          /metafield\(namespace: "soundx", key: "filter_keys"\)/,
        );
        assert.doesNotMatch(query, /products\(/);
        calls.push(variables);
        if (technicalConfig instanceof Error) throw technicalConfig;
        return (
          technicalConfig ?? { data: { collection: { filterKeys: null } } }
        );
      }
      if ("handle" in variables) {
        assert.match(
          query,
          /products\(first: \$first, filters: \$filters, after: \$after, sortKey: \$sortKey, reverse: \$reverse\)/,
        );
        assert.match(query, /pageInfo\s*{\s*hasNextPage\s+endCursor\s*}/);
        assert.match(
          query,
          /filters\s*{\s*id label type values\s*{\s*id label count input\s*}\s*}/,
        );
        assert.match(
          query,
          /localization\s*{\s*country\s*{\s*currency\s*{\s*isoCode/,
        );
      } else {
        assert.match(
          query,
          /query AllProducts\([^)]*\)\s*@inContext\(country: \$country, language: \$language\)\s*{\s*products\(first: \$first, after: \$after, sortKey: \$sortKey, reverse: \$reverse, query: \$query\)/,
        );
        assert.match(query, /pageInfo\s*{\s*hasNextPage\s+endCursor\s*}/);
        assert.doesNotMatch(query, /\bcollection\s*\(|\$handle\b/);
      }
      calls.push(variables);
      if (result instanceof Error) throw result;
      if (stockScan) return stockScan(variables);
      if (variables.filters) {
        if (!result.data?.collection) return result;
        let inStock = variables.filters.find(
          ({ available }) => available !== undefined,
        )?.available;
        let nodes = inStock ? [first] : [first, second];
        let pageInfo = { hasNextPage: false };
        if (paginatedAvailability) {
          nodes = variables.after === "more" ? [second] : [first];
          pageInfo =
            variables.after === "more"
              ? { hasNextPage: false }
              : { hasNextPage: true, endCursor: "more" };
        }
        if (emptyFilteredPage) nodes = [];
        return {
          errors:
            variables.includePriceBounds && priceBoundsError
              ? [
                  {
                    message: "Price bounds unavailable",
                    path: ["priceBounds", "products"],
                  },
                ]
              : result.errors,
          data: {
            ...result.data,
            priceBounds: variables.includePriceBounds
              ? priceBoundsResponse
              : undefined,
            collection: {
              ...collection,
              products: { ...productPage, nodes, pageInfo },
            },
          },
        };
      }
      return result;
    },
  }),
}));

let projectId = "test-main-collection";
process.env.WEAVERSE_PROJECT_ID = projectId;
process.env.WEAVERSE_HOST = "https://weaverse.example";
let page;
let pageRequests = [];
globalThis.fetch = async (input, init) => {
  assert.match(String(input), /\/api\/public\/project$/);
  assert.ok(connected);
  pageRequests.push(JSON.parse(init.body));
  return Response.json({
    page,
    project: { id: projectId, name: "SoundX", weaverseShopId: "shop-id" },
  });
};

let { WeaverseNextRootProvider } = await import("@weaverse/hydrogen/next");
let { createWeaverseNextServerClient } = await import(
  "@weaverse/hydrogen/next/server"
);
let { WEAVERSE_SERVER_COMPONENTS } = await import(
  "../../src/lib/weaverse/server-components.ts"
);
let { WEAVERSE_COMPONENTS } = await import(
  "../../src/lib/weaverse/components.ts"
);
let { themeSchema } = await import("../../src/lib/weaverse/theme-schema.ts");
let { WeaversePage } = await import("../../src/lib/weaverse/page.tsx");
let { default: CollectionPage } = await import(
  "../../src/app/collections/[handle]/page.tsx"
);
let { default: AllProductsPage } = await import(
  "../../src/app/products/page.tsx"
);
let { CatalogGrid } = await import("../../src/components/catalog-grid.tsx");
let { clientRequestContext } = await import(
  "../../src/lib/weaverse/request-context.ts"
);
let { schema, toolbarSchema, productGridSchema, GRID_DEFAULTS } = await import(
  "../../src/sections/main-collection/schema.ts"
);

function render(element) {
  return renderToStaticMarkup(
    createElement(WeaverseNextRootProvider, { themeSchema }, element),
  );
}

async function resolveRoute(
  Route,
  query,
  expectedVariables,
  handle = "speakers",
) {
  connected = false;
  calls.length = 0;
  directoryCalls.length = 0;
  pageRequests.length = 0;
  let shell = Route({
    params: Promise.resolve({ handle }),
    searchParams: Promise.resolve(query),
  });
  let child = shell.props.children;
  let element = await child.type(child.props);
  let listing =
    element.props.mainCollection ??
    element.props.children?.props.mainCollection;
  if (listing?.totalCount) listing.totalCount = await listing.totalCount;
  assert.deepEqual(
    calls,
    (Array.isArray(expectedVariables)
      ? expectedVariables
      : [expectedVariables]
    ).map((expected) =>
      Object.hasOwn(expected, "includeFilterKeys")
        ? {
            ...expected,
            includeProductCursors:
              expected.filters?.some(({ available }) => available === false) ??
              false,
          }
        : expected,
    ),
  );
  return element;
}

async function route(query = {}, filters) {
  let element = await resolveRoute(CollectionPage, query, {
    handle: "speakers",
    first: 16,
    includePriceBounds: false,
    includeFilterKeys: true,
    ...(filters === undefined ? {} : { filters }),
    ...(typeof query.after === "string" ? { after: query.after } : {}),
  });
  let { prelude } = await prerender(
    createElement(WeaverseNextRootProvider, { themeSchema }, element),
  );
  return (await new Response(prelude).text()).replaceAll("<!-- -->", "");
}

function catalogRoute(query = {}) {
  return resolveRoute(AllProductsPage, query, {
    first: 16,
    ...(typeof query.after === "string" ? { after: query.after } : {}),
  });
}

function assertProductLinks(card, href) {
  let links = card.match(/<a\b[^>]*>.*?<\/a>/g) ?? [];
  assert.equal(links.length, 2);
  for (let link of links) assert.ok(link.includes(`href="${href}"`));
  assert.match(links[1], /<h2\b/);
  return links[0];
}

assert.match(render(AllProductsPage({}).props.fallback), /Loading products…/);

let toolbar = { id: "toolbar", type: toolbarSchema.type };
let grid = {
  id: "grid",
  type: productGridSchema.type,
  data: {
    desktopColumns: "3",
    tabletColumns: "2",
    mobileColumns: "1",
    emptyStateText: "No speakers yet.",
    bestSellerProducts: [
      { id: second.id },
      { id: "gid://shopify/ProductVariant/11", handle: "first-speaker" },
      "11",
    ],
  },
};
let section = {
  id: "catalog",
  type: schema.type,
  data: { contentWidth: "full-width", verticalPadding: "large" },
  children: [{ id: toolbar.id }, { id: grid.id }],
};
let root = {
  id: "root",
  type: "main",
  children: [{ id: section.id }],
};
let shared = {
  id: "shared",
  type: "text-block",
  data: { heading: "Find your setup" },
};
function compose(main = section, products = grid, body = root) {
  page = {
    id: "collection-page",
    rootId: root.id,
    items: [body, main, toolbar, products],
  };
}

for (let block of [schema, toolbarSchema, productGridSchema]) {
  assert.equal(block.limit, 1);
  assert.equal(
    WEAVERSE_COMPONENTS.find(({ schema }) => schema.type === block.type).schema,
    block,
  );
  assert.equal(
    WEAVERSE_SERVER_COMPONENTS.find(({ schema }) => schema.type === block.type)
      .schema,
    block,
  );
}
assert.deepEqual(schema.childTypes, [
  toolbarSchema.type,
  productGridSchema.type,
]);
assert.deepEqual(schema.presets.children, [
  { type: toolbarSchema.type },
  { type: productGridSchema.type, ...GRID_DEFAULTS },
]);
assert.equal(toolbarSchema.settings?.length ?? 0, 0);
assert.equal(
  schema.enabled({ group: "body", page: { type: "COLLECTION" } }),
  true,
);
for (let group of ["body", "header", "footer"]) {
  assert.equal(
    schema.enabled({ group, page: { type: "ALL_PRODUCTS" } }),
    group === "body",
  );
}
assert.equal(
  schema.enabled({ group: "header", page: { type: "COLLECTION" } }),
  false,
);
assert.equal(
  schema.enabled({ group: "body", page: { type: "COLLECTION_LIST" } }),
  false,
);

compose();
let html = await route({ sort_by: "ignored", after: "ignored" });
assert.match(html, /data-wv-id="catalog" data-wv-type="main-collection"/);
assert.match(
  html,
  /data-content-width="full-width" data-vertical-padding="large"/,
);
assert.match(
  html,
  /data-wv-id="toolbar" data-wv-type="main-collection--toolbar"/,
);
assert.match(
  html,
  /data-wv-id="grid" data-wv-type="main-collection--product-grid"/,
);
assert.match(html, /--desktop-columns:3;--tablet-columns:2;--mobile-columns:1/);
assert.match(html, /data-product-count="">2 products/);
assert.doesNotMatch(html, /data-main-collection-fallback|<h1\b/);
assert.doesNotMatch(html, /javascript:invalid|old-product/);
assert.match(html, /speaker-black-angle-01\.jpg\?width=720/);
assert.match(html, /aria-label="4\.5\/5"/);
assert.match(html, />\(3\)</);
assert.match(html, /<del[^>]*>\$39\.99<\/del>/);
assert.match(html, /aria-label="Black" aria-pressed="true"/);
assert.match(html, /text-information">In stock \(2 units\)/);
assert.match(html, /text-information">Out of stock/);
let cards = html.match(/<article\b.*?<\/article>/g);
assert.equal(cards.length, 2);
let firstProductHref = "/products/first-speaker?variant=1%2B2#details";
assert.match(assertProductLinks(cards[0], firstProductHref), /<img\b/);
assertProductLinks(cards[1], "/products/second-speaker");
assert.match(cards[0], />First speaker</);
assert.doesNotMatch(cards[0], /Best Seller/);
assert.match(cards[1], />Second speaker</);
assert.match(
  cards[1],
  /background-color:var\(--color-primary-background\);color:var\(--color-text-inverse\)/,
);
assert.match(cards[1], /title="Best Seller"/);
assert.doesNotMatch(html, /Load More/);
assert.match(html, /<button(?=[^>]*\bdisabled="")[^>]*><span[^>]*>Filter/);
assert.match(html, /popoverTarget="[^"]+" aria-haspopup="menu"/i);
assert.match(html, /aria-checked="true"[^>]*>Default/);
for (let label of ["Add to cart", "Quick view", "Compare products"]) {
  let button = '<button(?=[^>]*\\bdisabled="")[^>]*aria-label="';
  assert.match(html, new RegExp(`${button}${label}"`));
}

let availabilityHtml = await route({ "filter.v.availability": "1" }, [
  { available: true },
]);
assert.match(availabilityHtml, />First speaker</);
assert.doesNotMatch(availabilityHtml, />Second speaker</);

paginatedAvailability = true;
let outOfStockPage = await resolveRoute(
  CollectionPage,
  { "filter.v.availability": "0" },
  [
    {
      handle: "speakers",
      first: 16,
      includePriceBounds: false,
      includeFilterKeys: true,
      filters: [{ available: false }],
    },
    {
      handle: "speakers",
      first: 16,
      includePriceBounds: false,
      filters: [{ available: false }],
      after: "more",
      includeFilterKeys: false,
    },
  ],
);
availabilityHtml = render(outOfStockPage);
assert.match(availabilityHtml, />Second speaker</);
assert.doesNotMatch(availabilityHtml, />First speaker<|Load More/);
paginatedAvailability = false;

let baseFacets = [
  {
    id: "availability-display-id",
    label: "Availability",
    type: "BOOLEAN",
    values: [
      {
        id: "instock",
        label: "Ready to ship",
        count: 1,
        input: '{"available":true}',
      },
      {
        id: "soldout",
        label: "Sold out",
        count: 1,
        input: '{"available":false}',
      },
    ],
  },
  {
    id: "shopify-display-only",
    label: "Color",
    type: "LIST",
    values: [
      {
        id: "swatch-1",
        label: "Midnight",
        count: 2,
        input: { variantOption: { name: "Finish / Color", value: "black" } },
      },
      {
        id: "swatch-2",
        label: "Pearl",
        count: 1,
        input: '{"variantOption":{"name":"Finish / Color","value":"white"}}',
      },
      { id: "bad-input", label: "Broken value", count: 1, input: "null" },
      {
        id: "unsupported",
        label: "Unsupported category",
        count: 1,
        input: '{"category":{"id":"gid://shopify/TaxonomyCategory/1"}}',
      },
    ],
  },
  {
    id: "price-display-id",
    label: "Price",
    type: "PRICE_RANGE",
    values: [
      {
        id: "range",
        label: "Price",
        count: 2,
        input: '{"price":{"min":0,"max":100}}',
      },
    ],
  },
  {
    id: "material-display-id",
    label: "Material",
    type: "LIST",
    values: [
      {
        id: "mat",
        label: "Aluminum",
        count: 1,
        input:
          '{"productMetafield":{"namespace":"spec","key":"material","value":"alu"}}',
      },
    ],
  },
];
productPage.filters = baseFacets;
result.data.localization = { country: { currency: { isoCode: "CAD" } } };
let colorParam = "filter.v.option.Finish%20%2F%20Color";
let combinedQuery = {
  isPreviewMode: "true",
  sectionType: schema.type,
  sessionId: "preview-session",
  campaign: ["one", "two"],
  before: "stale-before",
  after: "stale-after",
  "filter.v.availability": "0",
  "filter.v.price.gte": "",
  "filter.v.price.lte": "100.5",
  [colorParam]: ["black", "white"],
  "filter.p.m.spec.material": "alu",
  "filter.p.category": "gid://shopify/TaxonomyCategory/1",
};
let combinedFilters = [
  { price: { max: 100.5 } },
  { available: false },
  { variantOption: { name: "Finish / Color", value: "black" } },
  { variantOption: { name: "Finish / Color", value: "white" } },
  { productMetafield: { namespace: "spec", key: "material", value: "alu" } },
];
paginatedAvailability = true;
priceBoundsResponse = {
  products: {
    filters: [
      {
        type: "PRICE_RANGE",
        values: [{ input: '{"price":{"min":0,"max":299}}' }],
      },
    ],
  },
};
let combinedPage = await resolveRoute(CollectionPage, combinedQuery, [
  {
    handle: "speakers",
    first: 16,
    includePriceBounds: true,
    includeFilterKeys: true,
    after: "stale-after",
    priceFacetFilters: combinedFilters.slice(1),
    filters: combinedFilters,
  },
  {
    handle: "speakers",
    first: 16,
    includePriceBounds: false,
    filters: combinedFilters,
    after: "more",
    includeFilterKeys: false,
  },
]);
paginatedAvailability = false;
assert.equal(pageRequests.length, 0);
html = render(combinedPage);
assert.match(
  html,
  /<form[^>]*action="\/collections\/speakers"[^>]*method="get"/,
);
assert.match(
  html,
  /data-wv-id="[^"]+" data-wv-type="main-collection--toolbar"/,
);
assert.match(
  html,
  /<input[^>]*type="radio"[^>]*name="filter\.v\.availability"[^>]*checked=""[^>]*value="0"/,
);
assert.match(
  html,
  /<input(?=[^>]*type="checkbox")(?=[^>]*name="filter\.v\.option\.Finish%20%2F%20Color")(?=[^>]*checked="")[^>]*value="black"/,
);
assert.match(
  html,
  /<input(?=[^>]*type="checkbox")(?=[^>]*name="filter\.p\.m\.spec\.material")(?=[^>]*checked="")[^>]*value="alu"/,
);
assert.match(html, /Minimum price \(CAD\)/);
assert.match(html, /Maximum price \(CAD\)/);
assert.match(
  html,
  /<input(?=[^>]*step="any")(?=[^>]*name="filter\.v\.price\.gte")(?=[^>]*placeholder="From")[^>]*value=""/,
);
assert.match(
  html,
  /<input(?=[^>]*name="filter\.v\.price\.lte")(?=[^>]*placeholder="To")[^>]*value="100\.5"/,
);
assert.match(html, /The highest price is CA\$299\.00/);
assert.match(html, /name="campaign" value="one".*name="campaign" value="two"/);
assert.match(html, /name="sessionId" value="preview-session"/);
assert.doesNotMatch(
  html,
  /stale-before|stale-after|shopify-display-only|Broken value|Unsupported category/,
);
assert.match(html, />Second speaker</);
assert.doesNotMatch(html, />First speaker</);
let links = [
  ...html.matchAll(/href="([^"]+)" aria-label="Remove filter ([^"]+)"/g),
];
let midnightLink = links.find(([, , label]) => label === "Midnight");
assert.ok(midnightLink);
let removed = new URL(
  midnightLink[1].replaceAll("&amp;", "&"),
  "https://shop.example",
);
assert.deepEqual(removed.searchParams.getAll(colorParam), ["white"]);
assert.deepEqual(removed.searchParams.getAll("campaign"), ["one", "two"]);
assert.equal(removed.searchParams.get("sessionId"), "preview-session");
let clearLink = html.match(/href="([^"]+)">Clear all</);
assert.ok(clearLink);
let cleared = new URL(
  clearLink[1].replaceAll("&amp;", "&"),
  "https://shop.example",
);
assert.deepEqual(
  [...cleared.searchParams],
  [
    ["isPreviewMode", "true"],
    ["sectionType", schema.type],
    ["sessionId", "preview-session"],
    ["campaign", "one"],
    ["campaign", "two"],
  ],
);

compose();
assert.match(await route(), /The highest price is CA\$100\.00/);
let priceQuery = { "filter.v.price.lte": "100.5" };
let priceVariables = {
  handle: "speakers",
  first: 16,
  includePriceBounds: true,
  includeFilterKeys: true,
  priceFacetFilters: [],
  filters: [{ price: { max: 100.5 } }],
};
priceBoundsResponse = {
  products: {
    filters: [
      {
        type: "PRICE_RANGE",
        values: [
          { input: '{"price":{"max":-20}}' },
          { input: '{"price":{"max":"Infinity"}}' },
        ],
      },
    ],
  },
};
html = render(await resolveRoute(CollectionPage, priceQuery, priceVariables));
assert.doesNotMatch(html, /The highest price is/);
assert.match(html, />First speaker</);

priceBoundsResponse = null;
priceBoundsError = true;
html = render(await resolveRoute(CollectionPage, priceQuery, priceVariables));
assert.doesNotMatch(
  html,
  /The highest price is|Could not load collection products/,
);
assert.match(html, />First speaker</);
priceBoundsError = false;

productPage.filters = [];
html = await route();
assert.match(
  html,
  /<button(?=[^>]*disabled="")[^>]*><span[^>]*>Filter<\/span>/,
);
assert.doesNotMatch(html, /<details\b|Clear all/);
emptyFilteredPage = true;
html = await route({ [colorParam]: "discontinued" }, [
  { variantOption: { name: "Finish / Color", value: "discontinued" } },
]);
assert.match(html, /No products match your filters\./);
assert.match(html, /<details[^>]*><summary[^>]*><span[^>]*>Filter<\/span>/);
assert.match(html, /aria-label="Remove filter discontinued"/);
assert.match(html, /href="\/collections\/speakers">Clear all/);
assert.doesNotMatch(html, /<form\b|No speakers yet/);

result.errors = [
  { message: "Products unavailable", path: ["collection", "products"] },
];
html = await route({ [colorParam]: "discontinued" }, [
  { variantOption: { name: "Finish / Color", value: "discontinued" } },
]);
assert.match(html, /Could not load collection products\./);
assert.match(html, /href="\/collections\/speakers">Clear all/);
delete result.errors;

compose({ ...section, children: [{ id: grid.id }] });
html = await route({ [colorParam]: "discontinued" }, [
  { variantOption: { name: "Finish / Color", value: "discontinued" } },
]);
assert.match(html, /No products match your filters\./);
assert.doesNotMatch(html, /<form\b|Clear all/);
emptyFilteredPage = false;
delete productPage.filters;
delete result.data.localization;
compose();

await route({
  "filter.v.availability": ["0", "1"],
  "filter.v.price.gte": "nonsense",
  "filter.v.price.lte": "",
  "filter.v.option.Finish%broken": "black",
});

compose(section, {
  ...grid,
  data: {
    bestSellerProducts: [
      { id: 11, handle: "first-speaker" },
      { id: 22, handle: "second-speaker" },
    ],
  },
});
html = await route();
cards = html.match(/<article\b.*?<\/article>/g);
assert.match(cards[0], />First speaker</);
assert.match(cards[0], /title="Best Seller"/);
assert.match(cards[1], />Second speaker</);
assert.match(cards[1], /title="Best Seller"/);

compose(section, {
  ...grid,
  data: { bestSellerProducts: [{ id: 22, handle: "second-speaker" }] },
});
html = await route();
cards = html.match(/<article\b.*?<\/article>/g);
assert.match(cards[0], />First speaker</);
assert.doesNotMatch(cards[0], /title="Best Seller"/);
assert.match(cards[1], />Second speaker</);
assert.match(cards[1], /title="Best Seller"/);

compose(section, { ...grid, data: { bestSellerProducts: [] } });
productPage.pageInfo.hasNextPage = false;
html = await route();
assert.doesNotMatch(html, /Best Seller|Load More/);
assert.match(html, /--desktop-columns:4;--tablet-columns:3;--mobile-columns:2/);

compose({
  id: section.id,
  type: schema.type,
  childIds: [toolbar.id, grid.id, grid.id],
});
html = await route();
assert.equal([...html.matchAll(/data-wv-id="grid"/g)].length, 1);
assert.match(html, /data-product-count="">2 products/);
assert.doesNotMatch(html, /data-main-collection-fallback/);

compose({ ...section, children: [{ id: toolbar.id }], childIds: [grid.id] });
html = await route();
assert.match(html, /data-wv-id="toolbar"/);
assert.doesNotMatch(
  html,
  /data-product-count|data-wv-id="grid"|<article\b|data-main-collection-fallback/,
);

compose({ ...section, children: [], childIds: [toolbar.id, grid.id] });
html = await route();
assert.match(html, /data-wv-id="catalog"/);
assert.doesNotMatch(
  html,
  /data-wv-id="(?:toolbar|grid)"|<article\b|data-main-collection-fallback/,
);

compose(section, { ...grid, __hidden: true });
html = await route({ isDesignMode: "true" });
assert.match(html, /data-wv-id="toolbar"/);
assert.doesNotMatch(html, /data-product-count|data-wv-id="grid"|<article\b/);

compose({ ...section, children: [{ id: grid.id }] });
html = await route();
assert.match(html, />First speaker</);
assert.doesNotMatch(html, /data-wv-id="toolbar"|data-main-collection-fallback/);

countCalls.length = 0;
for (let [main, body] of [
  [{ ...section, __hidden: true }, root],
  [section, { ...root, children: [], childIds: [section.id] }],
]) {
  compose(main, grid, body);
  html = await route();
  assert.match(html, /data-wv-id="root" data-wv-type="main"/);
  assert.doesNotMatch(
    html,
    /data-main-collection-fallback|data-collection-fallback-heading|data-wv-id="catalog"|<article\b/,
  );
}

compose(section, grid, { ...root, children: [{ id: shared.id }] });
page.items.push(shared);
html = await route();
assert.match(html, /data-wv-id="shared" data-wv-type="text-block"/);
assert.match(html, /Find your setup/);
assert.doesNotMatch(
  html,
  /data-main-collection-fallback|data-wv-id="catalog"|<article\b/,
);
assert.deepEqual(countCalls, []);

page = undefined;
await assert.rejects(route(), /TEST_NOT_FOUND/);
assert.equal(pageRequests.length, 1);
let emptyDesign = await resolveRoute(
  CollectionPage,
  { isDesignMode: "true" },
  {
    handle: "speakers",
    first: 16,
    includePriceBounds: false,
    includeFilterKeys: true,
  },
);
assert.match(emptyDesign.props.children.props.data.page.id, /^fallback_page_/);
html = render(emptyDesign);
assert.match(html, /data-collection-design="".*data-wv-type="main"/);
assert.doesNotMatch(html, /data-main-collection-fallback|<article\b/);

compose();
productPage.nodes = [];
html = await route();
assert.match(html, /No speakers yet\./);
assert.match(html, /data-product-count="">0 products/);
assert.doesNotMatch(html, /<article\b|Load More/);

compose(section, { ...grid, data: { emptyStateText: " " } });
html = await route();
assert.match(html, /No products in this collection\./);
for (let failure of [
  { data: { collection: null }, errors: [{ message: "Failed" }] },
  new Error("Network failure"),
]) {
  result = failure;
  html = await route();
  assert.match(html, /Could not load collection products\./);
  assert.doesNotMatch(html, /No products|data-product-count|Load More/);
}

result = { data: { collection: null } };
await assert.rejects(route(), /TEST_NOT_FOUND/);

let previewQuery = { isPreviewMode: "true", sectionType: schema.type };
html = await route(previewQuery);
assert.match(html, /Products appear here on collection pages\./);
assert.doesNotMatch(html, /<article\b|data-main-collection-fallback/);

let previewClient = createWeaverseNextServerClient({
  projectId,
  components: WEAVERSE_SERVER_COMPONENTS,
  requestContext: {
    pageType: "INDEX",
    pathname: "/",
    searchParams: new URLSearchParams(previewQuery),
  },
});
let preview = await previewClient.loadPage({ type: "INDEX" });
let parent = preview.page.items.find(({ type }) => type === schema.type);
let previewToolbar = preview.page.items.find(
  ({ type }) => type === toolbarSchema.type,
);
let previewGrid = preview.page.items.find(
  ({ type }) => type === productGridSchema.type,
);
assert.deepEqual(parent.children, [
  { id: previewToolbar.id },
  { id: previewGrid.id },
]);
assert.deepEqual(previewGrid.data, GRID_DEFAULTS);
html = render(createElement(WeaversePage, { data: preview, projectId }));
for (let item of [parent, previewToolbar, previewGrid]) {
  assert.ok(html.includes(`data-wv-id="${item.id}"`));
}
assert.match(html, /Products appear here on collection pages\./);
assert.doesNotMatch(html, /<article\b|data-product-count|Load More/);

// Merchant setup fixture. Storefront returns these groups only after configuration.
let technicalMappings = {
  accessories: ["accessory_purpose"],
  "portable-speakers": ["battery_life"],
  headphones: ["battery_life"],
  soundbars: ["width"],
  "wireless-audio-systems": ["connectivity"],
  "spatial-audio-cinema": ["width"],
  "studio-reference-audio": ["headphone_weight"],
  "portable-sound-technology": ["battery_life"],
  "noise-control-focus": ["anc"],
  "compact-audio-engineering": ["weight_class"],
  "high-output-sound": ["max_spl"],
  "connected-home-audio": ["connectivity"],
  "audio-mobility-travel": ["weight_class"],
  "audiophile-essentials": ["driver_size"],
};
let fixtureChoices = {
  accessory_purpose: [["Stands & mounts"]],
  battery_life: [
    ["24 to under 40 hours", undefined, 2], // Pulse Max and Field One, 24 h.
    ["40 hours and over", undefined, 1], // Voyage 45, 40 h.
  ],
  width: [
    ["Under 90 cm"], // Fixture measured width 89 cm.
    ["90 to under 110 cm"], // Fixture measured width 90 cm.
    ["110 cm and over"], // Fixture measured width 110 cm.
  ],
  connectivity: [["HDMI eARC"], ["3.5 mm"]],
  headphone_weight: [["Under 250 g"], ["250 g and over"]],
  anc: [["Has ANC"]],
  weight_class: [["Under 0.5 kg"], ["0.5 to under 1 kg"], ["1 kg and over"]],
  max_spl: [["105 dB", "105"]],
  driver_size: [
    ["40 mm", "40"],
    ["50 mm", "50"],
  ],
};
function technicalFilter(key, value) {
  return { productMetafield: { namespace: "soundx_filter", key, value } };
}
function keysField(keys) {
  return { type: "list.single_line_text_field", value: JSON.stringify(keys) };
}
let technicalFacets = Object.entries(fixtureChoices).map(
  ([key, choices], index) => ({
    id: `opaque-${index}`,
    label: `Fixture facet ${index}`,
    type: "LIST",
    values: choices.map(([label, value = label, count = 1], option) => ({
      id: `choice-${option}`,
      label,
      count,
      input: JSON.stringify(technicalFilter(key, value)),
    })),
  }),
);
let vendorFacet = {
  id: "vendor",
  label: "Vendor",
  type: "LIST",
  values: [
    {
      id: "vendor-one",
      label: "SOUNDX",
      count: 2,
      input: '{"productVendor":"SOUNDX"}',
    },
  ],
};
let finishFacet = {
  id: "finish",
  label: "Finish",
  type: "LIST",
  values: Array.from({ length: 8 }, (_, index) => ({
    id: `finish-${index}`,
    label: `Finish ${index + 1}`,
    count: 1,
    input: JSON.stringify({
      variantOption: { name: "Finish", value: `finish-${index + 1}` },
    }),
  })),
};
let standardFacets = [
  ...baseFacets.filter(
    ({ type }) => type === "PRICE_RANGE" || type === "BOOLEAN",
  ),
  vendorFacet,
  finishFacet,
];
productPage.filters = [...standardFacets, ...technicalFacets];
productPage.nodes = [first, second];
result = {
  data: {
    collection,
    localization: { country: { currency: { isoCode: "CAD" } } },
  },
};
compose();

for (let [handle, keys] of Object.entries(technicalMappings)) {
  collection.filterKeys = keysField([...keys, "unrecognized", null, keys[0]]);
  html = render(
    await resolveRoute(
      CollectionPage,
      {},
      {
        handle,
        first: 16,
        includePriceBounds: false,
        includeFilterKeys: true,
      },
      handle,
    ),
  );
  let shown = [
    ...new Set(
      [...html.matchAll(/name="filter\.p\.m\.soundx_filter\.([a-z_]+)"/g)].map(
        ([, key]) => key,
      ),
    ),
  ];
  assert.deepEqual(shown.sort(), [...keys].sort(), handle);
  assert.match(html, /<details class="group\/facet[^>]*><summary[^>]*>Vendor/);
  assert.match(html, /SOUNDX \(2\)/);
  assert.match(html, /Show more \(3\)/);
  technicalConfig = {
    data: { collection: { filterKeys: collection.filterKeys } },
  };
  let urlFilters = Object.entries(fixtureChoices).map(
    ([key, [[label, value = label]]]) => [
      `filter.p.m.soundx_filter.${key}`,
      value,
    ],
  );
  let selected = Object.keys(fixtureChoices)
    .filter((key) => keys.includes(key))
    .map((key) => {
      let [[label, value = label]] = fixtureChoices[key];
      return technicalFilter(key, value);
    });
  let qualifiedHtml = render(
    await resolveRoute(
      CollectionPage,
      Object.fromEntries(urlFilters),
      [
        { handle },
        {
          handle,
          first: 16,
          includePriceBounds: false,
          includeFilterKeys: false,
          filters: selected,
        },
      ],
      handle,
    ),
  );
  assert.equal(
    [...qualifiedHtml.matchAll(/aria-label="Remove filter /g)].length,
    keys.length,
  );
}

for (let [handle, key, value] of [
  ["headphones", "battery_life", "40 hours and over"],
  ["soundbars", "width", "90 to under 110 cm"],
  ["wireless-audio-systems", "connectivity", "HDMI eARC"],
]) {
  let param = `filter.p.m.soundx_filter.${key}`;
  let expired = "Expired choice";
  let keys = technicalMappings[handle];
  technicalConfig = { data: { collection: { filterKeys: keysField(keys) } } };
  let filters = [
    { price: { max: 100.5 } },
    { available: false },
    technicalFilter(key, value),
    technicalFilter(key, expired),
  ];
  let url = new URL(
    `https://shop.example/collections/${handle}?${new URLSearchParams([
      [param, value],
      [param, expired],
      ["filter.p.m.soundx_filter.accessory_purpose", "Stands & mounts"],
      ["filter.v.option.Finish", "finish-8"],
      ["filter.v.availability", "0"],
      ["filter.v.price.lte", "100.5"],
      ["campaign", "one"],
      ["campaign", "two"],
      ["before", "stale"],
      ["after", "stale"],
    ])}`,
  );
  filters.splice(4, 0, {
    variantOption: { name: "Finish", value: "finish-8" },
  });
  let query = Object.fromEntries(
    [...url.searchParams.keys()].map((name) => [
      name,
      url.searchParams.getAll(name),
    ]),
  );
  paginatedAvailability = true;
  html = render(
    await resolveRoute(
      CollectionPage,
      query,
      [
        { handle },
        {
          handle,
          first: 16,
          includePriceBounds: true,
          after: "stale",
          priceFacetFilters: filters.slice(1),
          filters,
          includeFilterKeys: false,
        },
        {
          handle,
          first: 16,
          includePriceBounds: false,
          filters,
          includeFilterKeys: false,
          after: "more",
        },
      ],
      handle,
    ),
  );
  paginatedAvailability = false;
  assert.match(html, new RegExp(`action="/collections/${handle}"`));
  assert.match(html, /type="hidden"[^>]*value="Expired choice"/);
  assert.match(html, /aria-label="Remove filter Expired choice"/);
  assert.doesNotMatch(html.split('role="menu"')[0], /accessory_purpose|stale/);
  assert.match(html, /Show more \(2\)/);
  let finish = html.match(
    /<legend class="sr-only">Finish<\/legend>(.*?)<\/fieldset>/,
  )?.[1];
  assert.ok(finish);
  let ids = finish.match(/<div id="([^"]+)"/);
  assert.ok(ids);
  assert.equal(finish.match(/<summary aria-controls="([^"]+)"/)?.[1], ids[1]);
  assert.deepEqual(
    [
      ...finish.matchAll(
        /name="filter\.v\.option\.finish"([^>]*)value="(finish-\d+)"/gi,
      ),
    ].map(([, attrs, value]) => [value, attrs.includes('checked=""')]),
    Array.from({ length: 8 }, (_, index) => [
      `finish-${index + 1}`,
      index === 7,
    ]),
  );
  assert.ok(finish.indexOf('value="finish-8"') < finish.indexOf("<summary"));
  let link = html.match(
    /href="([^"]+)" aria-label="Remove filter Expired choice"/,
  );
  assert.ok(link);
  let removed = new URL(link[1].replaceAll("&amp;", "&"), url);
  assert.deepEqual(removed.searchParams.getAll(param), [value]);
  assert.deepEqual(removed.searchParams.getAll("campaign"), ["one", "two"]);
  assert.equal(removed.searchParams.get("filter.v.price.lte"), "100.5");
  let clear = html.match(/href="([^"]+)">Clear all/);
  assert.equal(
    clear?.[1],
    `/collections/${handle}?campaign=one&amp;campaign=two`,
  );
}

// An enabled field can disappear from results and its applied value stays removable.
technicalConfig = { data: { collection: { filterKeys: keysField(["anc"]) } } };
productPage.filters = standardFacets;
html = render(
  await resolveRoute(
    CollectionPage,
    { "filter.p.m.soundx_filter.anc": "Has ANC" },
    [
      { handle: "headphones" },
      {
        handle: "headphones",
        first: 16,
        includePriceBounds: false,
        includeFilterKeys: false,
        filters: [technicalFilter("anc", "Has ANC")],
      },
    ],
    "headphones",
  ),
);
assert.match(html, /Remove filter Has ANC/);
assert.doesNotMatch(html, /Fixture facet/);

productPage.filters = [...standardFacets, ...technicalFacets];
for (let config of [
  undefined,
  new Error("Unavailable"),
  {
    data: { collection: { filterKeys: keysField(["anc"]) } },
    errors: [{ message: "Unavailable" }],
  },
  {
    data: { collection: { filterKeys: { ...keysField([]), value: "broken" } } },
  },
]) {
  technicalConfig = config;
  html = render(
    await resolveRoute(
      CollectionPage,
      {
        "filter.p.m.soundx_filter.anc": "Has ANC",
        "filter.p.vendor": "SOUNDX",
      },
      [
        { handle: "headphones" },
        {
          handle: "headphones",
          first: 16,
          includePriceBounds: false,
          includeFilterKeys: false,
          filters: [{ productVendor: "SOUNDX" }],
        },
      ],
      "headphones",
    ),
  );
  assert.match(
    html,
    /<details open="" class="group\/facet[^>]*><summary[^>]*>Vendor/,
  );
  assert.doesNotMatch(html, /Fixture facet|Has ANC|Could not load/);
}
collection.filterKeys = keysField(["anc"]);
result.errors = [
  { message: "Config unavailable", path: ["collection", "filterKeys"] },
];
html = render(
  await resolveRoute(
    CollectionPage,
    {},
    {
      handle: "headphones",
      first: 16,
      includePriceBounds: false,
      includeFilterKeys: true,
    },
    "headphones",
  ),
);
assert.match(html, /SOUNDX \(2\)/);
assert.doesNotMatch(html, /Fixture facet|Could not load/);
delete result.errors;
delete collection.filterKeys;
productPage.filters = undefined;
technicalConfig = undefined;

let catalogProducts = [
  first,
  second,
  ...Array.from({ length: 14 }, (_, index) => ({
    ...second,
    id: `gid://shopify/Product/${index + 30}`,
    title: `Catalog product ${index + 3}`,
  })),
];
let catalogPage = {
  nodes: catalogProducts,
  pageInfo: { hasNextPage: true, endCursor: "catalog-cursor" },
};
result = { data: { products: catalogPage } };
compose(section, {
  ...grid,
  data: {
    ...grid.data,
    emptyStateText: "Check back for new arrivals.",
    bestSellerProducts: [{ id: 22, handle: "second-speaker" }],
  },
});
let element = await catalogRoute({
  sort_by: "ignored",
  after: "ignored",
  tag: ["audio", "portable"],
});
assert.equal(pageRequests.length, 1);
assert.deepEqual(pageRequests[0].params, { type: "ALL_PRODUCTS" });
assert.equal(new URL(pageRequests[0].url).pathname, "/products");
let requestContext = clientRequestContext(element.props.data);
assert.equal(requestContext.pathname, "/products");
assert.equal(requestContext.pageType, "ALL_PRODUCTS");
assert.equal(requestContext.handle, undefined);
assert.deepEqual(requestContext.searchParams.getAll("tag"), [
  "audio",
  "portable",
]);
assert.equal(requestContext.searchParams.get("sort_by"), "ignored");
assert.equal(requestContext.searchParams.get("after"), "ignored");
html = render(element);
for (let item of [section, toolbar, grid]) {
  assert.ok(
    html.includes(`data-wv-id="${item.id}" data-wv-type="${item.type}"`),
  );
}
assert.match(
  html,
  /data-content-width="full-width" data-vertical-padding="large"/,
);
assert.match(html, /--desktop-columns:3;--tablet-columns:2;--mobile-columns:1/);
assert.match(html, /data-product-count="">16 products/);
assert.doesNotMatch(
  html,
  /javascript:invalid|old-product|data-main-collection-fallback/,
);
assert.match(html, /aria-label="Black" aria-pressed="true"/);
assert.match(
  html,
  /<a[^>]*rel="next"[^>]*href="\/products\?sort_by=ignored&amp;after=catalog-cursor&amp;tag=audio&amp;tag=portable"[^>]*>Load More<\/a>/,
);
cards = html.match(/<article\b.*?<\/article>/g);
assert.equal(cards.length, 16);
assert.match(assertProductLinks(cards[0], firstProductHref), /<img\b/);
assertProductLinks(cards[1], "/products/second-speaker");
let defaultGrid = render(
  createElement(CatalogGrid, {
    products: element.props.mainCollection.products.slice(0, 1),
    empty: null,
  }),
);
assert.match(assertProductLinks(defaultGrid, firstProductHref), /<img\b/);
assert.doesNotMatch(cards[0], /title="Best Seller"/);
assert.match(cards[1], /title="Best Seller"/);

catalogPage.pageInfo.hasNextPage = false;
assert.doesNotMatch(render(await catalogRoute()), /Load More/);
catalogPage.nodes = [];
html = render(await catalogRoute());
assert.match(html, /Check back for new arrivals\./);
assert.match(html, /data-product-count="">0 products/);
assert.doesNotMatch(html, /No products in the catalog|<article\b|Load More/);

compose(section, { ...grid, data: { emptyStateText: " " } });
html = render(await catalogRoute());
assert.match(html, /No products in the catalog\./);
for (let failure of [
  { data: { products: catalogPage }, errors: [{ message: "Failed" }] },
  new Error("Network failure"),
]) {
  result = failure;
  html = render(await catalogRoute());
  assert.match(html, /Could not load catalog products\./);
  assert.doesNotMatch(html, /No products|data-product-count|Load More/);
}

catalogPage.nodes = catalogProducts;
result = { data: { products: catalogPage } };
for (let main of [
  { ...section, children: [{ id: toolbar.id }] },
  { ...section, children: [], childIds: [grid.id] },
  { ...section, children: [{ id: "missing-grid" }] },
]) {
  compose(main);
  html = render(await catalogRoute());
  assert.match(html, /data-wv-id="catalog"/);
  assert.doesNotMatch(html, /data-wv-id="grid"|<article\b|Load More/);
}
page = {
  id: "empty-catalog",
  rootId: root.id,
  items: [{ ...root, children: [] }],
};
html = render(await catalogRoute());
assert.doesNotMatch(html, /data-main-collection|<article\b/);
compose(section, grid, { ...root, children: [], childIds: [section.id] });
assert.doesNotMatch(
  render(await catalogRoute()),
  /data-main-collection|<article\b/,
);

page = undefined;
await assert.rejects(catalogRoute(), /TEST_NOT_FOUND/);
element = await catalogRoute({ isDesignMode: "true" });
assert.match(element.props.data.page.id, /^fallback_page_/);
assert.doesNotMatch(render(element), /data-main-collection|<article\b/);

element = await catalogRoute({ ...previewQuery, tag: ["audio", "portable"] });
assert.equal(pageRequests.length, 0);
assert.equal(element.props.data.page.id, "weaverse-preview-page");
requestContext = clientRequestContext(element.props.data);
assert.equal(requestContext.isPreviewMode, true);
assert.equal(requestContext.sectionType, schema.type);
assert.equal(requestContext.pageType, "ALL_PRODUCTS");
assert.equal(requestContext.pathname, "/products");
assert.deepEqual(requestContext.searchParams.getAll("tag"), [
  "audio",
  "portable",
]);
html = render(element);
for (let type of [schema.type, toolbarSchema.type, productGridSchema.type]) {
  assert.ok(html.includes(`data-wv-type="${type}"`));
}
assert.equal((html.match(/<article\b/g) ?? []).length, 16);
assert.doesNotMatch(html, /\bdata-appended=|--collection-card-delay:/);
assert.match(html, /--desktop-columns:4;--tablet-columns:3;--mobile-columns:2/);

let hero = {
  id: "hero",
  type: "collection-hero",
  data: {
    label: "SoundX catalog",
    catalogHeading: "Shop audio",
    catalogDescription: "Find your next speaker.",
    image: {
      url: "https://cdn.shopify.com/catalog-hero.jpg",
      altText: "Audio equipment",
    },
    headingLevel: "h2",
  },
};
let nav = { id: "nav", type: "collection-navigation" };
let getSchema = (type) =>
  WEAVERSE_COMPONENTS.find(({ schema }) => schema.type === type).schema;
let isEnabled = ({ enabled }, type, group = "body") =>
  typeof enabled === "function"
    ? enabled({ group, page: { type } })
    : enabled !== false;
for (let { schema } of WEAVERSE_COMPONENTS) {
  assert.equal(
    isEnabled(schema, "ALL_PRODUCTS"),
    isEnabled(schema, "COLLECTION"),
    schema.type,
  );
}
for (let type of [hero.type, nav.type, section.type]) {
  let schema = getSchema(type);
  assert.equal(isEnabled(schema, "ALL_PRODUCTS"), true);
  assert.equal(isEnabled(schema, "ALL_PRODUCTS", "header"), false);
  assert.equal(isEnabled(schema, "ALL_PRODUCTS", "footer"), false);
  assert.equal(isEnabled(schema, "INDEX"), false);
}
assert.equal(isEnabled(getSchema(shared.type), "ALL_PRODUCTS"), true);
for (let type of [
  "collection-directory",
  "ads",
  "article-item",
  "promotions-tiles",
]) {
  assert.equal(isEnabled(getSchema(type), "ALL_PRODUCTS"), false, type);
}

function composeCatalog(items, navigation = nav) {
  page = {
    id: "authored-catalog",
    rootId: root.id,
    items: [
      { ...root, children: items.map(({ id }) => ({ id })) },
      section,
      toolbar,
      grid,
      hero,
      navigation,
      shared,
    ],
  };
}

for (let order of [
  [hero, nav, section, shared],
  [shared, section, hero, nav],
]) {
  composeCatalog(order);
  html = render(await catalogRoute());
  assert.deepEqual(directoryCalls, [{ first: 250 }]);
  assert.deepEqual(
    [...html.matchAll(/data-wv-id="(hero|nav|catalog|shared)"/g)].map(
      ([, id]) => id,
    ),
    order.map(({ id }) => id),
  );
  assert.match(html, /<h2[^>]*data-collection-hero-title="">Shop audio<\/h2>/);
  assert.match(html, /SoundX catalog.*Find your next speaker\./);
  assert.match(html, /catalog-hero\.jpg\?width=1480[^>]*alt="Audio equipment"/);
  assert.match(html, /Find your setup/);
  assert.match(html, /data-product-count="">16 products/);
  assert.deepEqual(
    [...html.matchAll(/href="\/collections\/([^"]+)"/g)].map(
      ([, handle]) => handle,
    ),
    ["speakers", "headphones"],
  );
  assert.doesNotMatch(html, /aria-current|data-main-collection-fallback/);
}

result = { data: { collection } };
html = await route();
assert.deepEqual(directoryCalls, [{ first: 250 }]);
assert.match(html, /data-collection-hero-title="">Speakers/);
let speakersLink = html.match(
  /<a(?![^>]*role="menuitemradio")[^>]*href="\/collections\/speakers"[^>]*>/,
);
assert.match(speakersLink?.[0] ?? "", /aria-current="page"/);
assert.doesNotMatch(html, /Shop audio|Find your next speaker/);
result = { data: { products: catalogPage } };

hero.data = { ...hero.data };
delete hero.data.catalogHeading;
delete hero.data.catalogDescription;
html = render(await catalogRoute());
assert.match(html, /data-collection-hero-title="">All products</);
assert.doesNotMatch(
  html,
  /Find your next speaker|The collection title and description/,
);
hero.data = { ...hero.data, catalogHeading: "", catalogDescription: "" };
html = render(await catalogRoute());
assert.match(html, /SoundX catalog/);
assert.match(html, /catalog-hero\.jpg/);
assert.doesNotMatch(
  html,
  /data-collection-hero-title|All products|Find your next speaker|The collection title and description/,
);

for (let items of [
  [hero, section],
  [hero, nav, section],
]) {
  composeCatalog(items, { ...nav, __hidden: items.includes(nav) });
  html = render(await catalogRoute());
  assert.deepEqual(directoryCalls, []);
  assert.doesNotMatch(html, /data-wv-type="collection-navigation"/);
}

composeCatalog([hero, section]);
element = await catalogRoute({ isDesignMode: "true" });
assert.deepEqual(directoryCalls, [{ first: 250 }]);
assert.deepEqual(element.props.directory, {
  status: "ready",
  tiles: directoryNodes,
});
assert.doesNotMatch(render(element), /data-wv-type="collection-navigation"/);

composeCatalog([hero, nav, section, shared]);
directoryFailure = true;
element = await catalogRoute();
assert.deepEqual(directoryCalls, [{ first: 250 }]);
assert.deepEqual(element.props.directory, { status: "error" });
html = render(element);
assert.match(html, /SoundX catalog.*data-product-count="">16 products/);
assert.doesNotMatch(
  html,
  /data-wv-type="collection-navigation"|Private directory error/,
);
html = render(await catalogRoute({ isDesignMode: "true" }));
assert.deepEqual(directoryCalls, [{ first: 250 }]);
assert.match(html, /Could not load collections\./);
assert.match(html, /data-product-count="">16 products/);
assert.doesNotMatch(html, /Private directory error/);
directoryFailure = false;

for (let type of [hero.type, nav.type]) {
  element = await catalogRoute({ isPreviewMode: "true", sectionType: type });
  assert.equal(pageRequests.length, 0);
  assert.equal(element.props.data.page.id, "weaverse-preview-page");
  html = render(element);
  if (type === hero.type) {
    assert.deepEqual(directoryCalls, []);
    assert.match(html, /data-collection-hero-title="">All products</);
    assert.doesNotMatch(html, /The collection title and description/);
  } else {
    assert.deepEqual(directoryCalls, [{ first: 250 }]);
    assert.match(html, /href="\/collections\/speakers"/);
    assert.doesNotMatch(html, /aria-current/);
  }
}

delete process.env.WEAVERSE_PROJECT_ID;
await assert.rejects(catalogRoute(), /TEST_NOT_FOUND/);

process.env.WEAVERSE_PROJECT_ID = projectId;

// The displayed cursor must be the last matching edge, even when the raw page
// contains more matches and the next raw page has not been read.
let { GET: readNextListing } = await import(
  "../../src/app/api/main-collection/[...listing]/route.ts"
);
let rawProducts = Array.from({ length: 64 }, (_, index) => ({
  ...second,
  id: `gid://shopify/Product/${1000 + index}`,
  title: `Stock fixture ${index}`,
  availableForSale: index % 3 === 0,
}));
let stockMatches = rawProducts.filter(
  ({ availableForSale }) => !availableForSale,
);
let cursorAt = (index) => `stock=${index}+/`;
let firstBoundary = cursorAt(rawProducts.indexOf(stockMatches[15]));
let secondBoundary = cursorAt(rawProducts.indexOf(stockMatches[31]));
let failure;
stockScan = (variables) => {
  assert.equal(variables.first, 16);
  assert.equal(variables.includeProductCursors, true);
  assert.deepEqual(variables.filters, [{ available: false }]);
  let start = variables.after
    ? rawProducts.findIndex((_, index) => cursorAt(index) === variables.after) +
      1
    : 0;
  if (variables.after)
    assert.ok(start > 0, "Shopify receives the decoded cursor");
  if (start > 0 && failure === "later-page") {
    return { errors: [{ message: "fixture upstream failure" }] };
  }
  let nodes = rawProducts.slice(start, start + variables.first);
  let products = {
    nodes,
    edges: nodes.map((node, index) => ({
      node: { id: node.id },
      cursor:
        failure === "matching-cursor" &&
        cursorAt(start + index) === firstBoundary
          ? ""
          : cursorAt(start + index),
    })),
    pageInfo: {
      hasNextPage: start + nodes.length < rawProducts.length,
      endCursor:
        failure === "raw-cursor" ? null : cursorAt(start + nodes.length - 1),
    },
    filters: [
      {
        id: "filter.p.vendor",
        label: "Brand",
        type: "LIST",
        values: [
          {
            id: "filter.p.vendor.fixture",
            label: start === 0 ? "Initial vendor" : "Lookahead vendor",
            count: 1,
            input: '{"productVendor":"Fixture"}',
          },
        ],
      },
    ],
  };
  return { data: { collection: { ...collection, products } } };
};

compose();
let stockQuery = {
  "filter.v.availability": "0",
  isPreviewMode: "true",
  sectionType: schema.type,
  sessionId: "fixture-preview",
  campaign: ["one", "two"],
  before: "discard-me",
  after: ["ambiguous-1", "ambiguous-2"],
};
let stockRead = (after, includeFilterKeys) => ({
  handle: "speakers",
  first: 16,
  includeFilterKeys,
  includePriceBounds: false,
  filters: [{ available: false }],
  ...(after ? { after } : {}),
});
function readLoadMoreHref(markup) {
  let href = markup.match(
    /<a[^>]*rel="next"[^>]*href="([^"]+)"[^>]*>Load More<\/a>/,
  )?.[1];
  assert.ok(href, "the server rendered a navigable Load More link");
  return href.replaceAll("&amp;", "&");
}
function readStockTitles(markup) {
  return [...markup.matchAll(/>Stock fixture \d+</g)].map(([title]) =>
    title.slice(1, -1),
  );
}

html = render(
  await resolveRoute(CollectionPage, stockQuery, [
    stockRead(undefined, true),
    stockRead(cursorAt(15), false),
  ]),
);
let secondHref = readLoadMoreHref(html);
let secondURL = new URL(secondHref, "http://shop.example");
assert.equal(secondURL.pathname, "/collections/speakers");
assert.deepEqual(secondURL.searchParams.getAll("after"), [firstBoundary]);
assert.equal(secondURL.searchParams.has("before"), false);
assert.deepEqual(secondURL.searchParams.getAll("campaign"), ["one", "two"]);
assert.equal(secondURL.searchParams.get("sessionId"), "fixture-preview");
assert.equal(secondURL.searchParams.get("filter.v.availability"), "0");
assert.match(html, /Initial vendor/);
assert.doesNotMatch(html, /Lookahead vendor/);
assert.match(html, /data-product-count="">16 products/);
assert.deepEqual(
  readStockTitles(html),
  stockMatches.slice(0, 16).map(({ title }) => title),
);

let nextStock = (href) =>
  readNextListing(
    new Request(`http://shop.example/api/main-collection${href}`),
    {
      params: Promise.resolve({ listing: ["collections", "speakers"] }),
    },
  );
calls.length = 0;
let next = await nextStock(secondHref);
assert.equal(next.status, 200);
assert.equal(next.headers.get("cache-control"), "no-store");
let secondSlice = await next.json();
assert.equal(calls[0].after, firstBoundary);
assert.equal(
  new URL(secondSlice.nextHref, secondURL).searchParams.get("after"),
  secondBoundary,
);
assert.deepEqual(
  secondSlice.products.map(({ title }) => title),
  stockMatches.slice(16, 32).map(({ title }) => title),
);
next = await nextStock(secondSlice.nextHref);
assert.equal(next.status, 200);
let thirdSlice = await next.json();
assert.equal(thirdSlice.nextHref, undefined);
assert.deepEqual(
  thirdSlice.products.map(({ title }) => title),
  stockMatches.slice(32).map(({ title }) => title),
);

// A direct URL renders precisely one slice, even if the app could have
// reached the same URL by appending in an earlier browser document.
let directQuery = { ...stockQuery, before: undefined, after: firstBoundary };
html = render(
  await resolveRoute(CollectionPage, directQuery, [
    stockRead(firstBoundary, true),
    stockRead(cursorAt(39), false),
  ]),
);
assert.deepEqual(
  readStockTitles(html),
  secondSlice.products.map(({ title }) => title),
);
assert.equal(readLoadMoreHref(html), secondSlice.nextHref);
assert.doesNotMatch(html, /\bdata-appended=|--collection-card-delay:/);
for (failure of ["later-page", "raw-cursor", "matching-cursor"]) {
  let failed = render(
    await resolveRoute(
      CollectionPage,
      stockQuery,
      failure === "raw-cursor"
        ? [stockRead(undefined, true)]
        : [stockRead(undefined, true), stockRead(cursorAt(15), false)],
    ),
  );
  assert.doesNotMatch(failed, /<article\b|Load More/);
  assert.match(failed, /Could not load collection products/);
}
failure = "later-page";
assert.equal((await nextStock(secondHref)).status, 502);
assert.equal((await nextStock(`${secondHref}&after=another`)).status, 400);
let stockFixture = stockScan;
stockScan = undefined;
compose();
result = {
  data: {
    products: {
      nodes: stockMatches.slice(16, 32),
      pageInfo: { hasNextPage: false, endCursor: "tail" },
    },
  },
};
let catalogTailQuery = { after: "catalog-next=+/", campaign: "one" };
html = render(await catalogRoute(catalogTailQuery));
assert.deepEqual(
  readStockTitles(html),
  stockMatches.slice(16, 32).map(({ title }) => title),
);
assert.match(html, /data-product-count="">16 products/);
assert.doesNotMatch(html, /Load More/);
calls.length = 0;
next = await readNextListing(
  new Request(
    `http://shop.example/api/main-collection/products?${new URLSearchParams(catalogTailQuery)}`,
  ),
  { params: Promise.resolve({ listing: ["products"] }) },
);
assert.equal(next.status, 200);
assert.deepEqual(calls, [{ first: 16, after: catalogTailQuery.after }]);
assert.deepEqual(
  (await next.json()).products.map(({ title }) => title),
  readStockTitles(html),
);

let alignment = productGridSchema.settings
  .find(({ group }) => group === "Layout")
  .inputs.find(({ name }) => name === "loadMoreAlignment");
assert.equal(alignment.defaultValue, "design-default");
assert.deepEqual(
  alignment.configs.options.map(({ label }) => label),
  ["Design default", "Left", "Center", "Right"],
);
result.data.products.pageInfo.hasNextPage = true;
for (let [value, alignmentClass] of [
  [undefined, "justify-center"],
  ["design-default", "justify-center"],
  ["left", "justify-start"],
  ["center", "justify-center"],
  ["right", "justify-end"],
]) {
  compose(section, {
    ...grid,
    data: { ...grid.data, loadMoreAlignment: value },
  });
  html = render(await catalogRoute());
  assert.equal(readLoadMoreHref(html), "/products?after=tail");
  assert.match(html, new RegExp(`class="mt-9 flex ${alignmentClass}"`));
  assert.match(html, /data-product-count="">16 products/);
}

// The count follows the grid's effective filters and product availability,
// even when Shopify matches an unavailable variant on an in-stock product.
compose();
failure = undefined;
stockScan = (variables) => {
  assert.equal(variables.sortKey, "PRICE");
  assert.equal(variables.reverse, true);
  return stockFixture(variables);
};
countCalls.length = 0;
countResponse = (variables) => {
  assert.deepEqual(variables.filters, [{ available: false }]);
  assert.equal(variables.checkStock, true);
  let nodes = variables.after
    ? rawProducts.slice(25)
    : rawProducts.slice(0, 26);
  return {
    data: {
      collection: {
        products: {
          nodes,
          pageInfo: { hasNextPage: !variables.after, endCursor: "count-next" },
        },
      },
    },
  };
};
let sortedStock = {
  ...stockQuery,
  "filter.v.availability": ["0", "0"],
  sort_by: "price-descending",
};
let sortedReads = [
  stockRead(undefined, true),
  stockRead(cursorAt(15), false),
].map((read) => ({ ...read, sortKey: "PRICE", reverse: true }));
let sortedElement = await resolveRoute(
  CollectionPage,
  sortedStock,
  sortedReads,
);
html = render(sortedElement);
assert.match(html, new RegExp(`Showing 16 of ${stockMatches.length} products`));
assert.match(
  html,
  /<button[^>]*aria-haspopup="menu"[^>]*><span[^>]*>Sort by: Price: high to low<\/span>/,
);
assert.match(html, /aria-checked="true"[^>]*>Price: high to low/);
let defaultLink = html.match(
  /<a role="menuitemradio"[^>]*href="([^"]+)"[^>]*>Default/,
);
let defaultParams = new URL(defaultLink[1].replaceAll("&amp;", "&"), secondURL)
  .searchParams;
assert.deepEqual(defaultParams.getAll("campaign"), ["one", "two"]);
assert.equal(defaultParams.get("sessionId"), "fixture-preview");
assert.deepEqual(defaultParams.getAll("filter.v.availability"), ["0", "0"]);
for (let key of ["before", "after", "sort_by"])
  assert.equal(defaultParams.has(key), false);
let sortedNext = readLoadMoreHref(html);
assert.equal(
  new URL(sortedNext, secondURL).searchParams.get("after"),
  firstBoundary,
);
next = await nextStock(sortedNext);
assert.equal(next.status, 200);
let appended = await next.json();
assert.equal(appended.totalCount, undefined);
assert.equal(countCalls.length, 2);
let listing = sortedElement.props.children.props.mainCollection;
listing.products = [...listing.products, ...appended.products];
assert.match(
  render(sortedElement),
  new RegExp(`Showing 32 of ${stockMatches.length} products`),
);
stockScan = undefined;

countCalls.length = 0;
countResponse = () => ({
  data: {
    products: {
      nodes: [{ id: first.id }, { id: second.id }],
      pageInfo: { hasNextPage: false },
    },
  },
});
result = {
  data: {
    products: { nodes: [second, first], pageInfo: { hasNextPage: false } },
  },
};
for (let [sort_by, sortKey, reverse] of [
  ["best-selling", "BEST_SELLING", false],
  ["created-descending", "CREATED_AT", true],
  ["price-ascending", "PRICE", false],
  ["price-descending", "PRICE", true],
]) {
  html = render(
    await resolveRoute(
      AllProductsPage,
      { sort_by },
      { first: 16, sortKey, reverse },
    ),
  );
  assert.match(html, /Showing 2 of 2 products/);
  assert.ok(html.indexOf(">Second speaker<") < html.indexOf(">First speaker<"));
}
assert.deepEqual(countCalls, [{}]);
html = render(
  await catalogRoute({ sort_by: ["best-selling", "price-ascending"] }),
);
assert.match(
  html,
  /<button[^>]*aria-haspopup="menu"[^>]*aria-label="Sort by: Default"[^>]*><span[^>]*>Sort by: Default<\/span>/,
);
assert.match(html, /aria-checked="true"[^>]*>Default/);

// Empty success and partial GraphQL failure are distinct, even with data.
result = {
  data: {
    collection: {
      ...collection,
      products: { nodes: [], pageInfo: { hasNextPage: false } },
    },
  },
};
let emptyRead = (handle) => ({
  handle,
  first: 16,
  includePriceBounds: false,
  includeFilterKeys: true,
});
let emptyCount = {
  data: {
    collection: { products: { nodes: [], pageInfo: { hasNextPage: false } } },
  },
};
countResponse = () => ({
  ...emptyCount,
  errors: [{ message: "Partial result" }],
});
html = render(
  await resolveRoute(
    CollectionPage,
    {},
    emptyRead("empty-result"),
    "empty-result",
  ),
);
assert.match(html, /data-product-count="">0 products/);
assert.doesNotMatch(html, /Showing 0 of 0/);
countResponse = () => emptyCount;
html = render(
  await resolveRoute(
    CollectionPage,
    {},
    emptyRead("empty-result"),
    "empty-result",
  ),
);
assert.match(html, /Showing 0 of 0 products/);
for (let endCursor of [null, "repeated"]) {
  countCalls.length = 0;
  countResponse = () => ({
    data: {
      collection: {
        products: {
          nodes: [{ id: first.id }],
          pageInfo: { hasNextPage: true, endCursor },
        },
      },
    },
  });
  html = render(
    await resolveRoute(
      CollectionPage,
      {},
      emptyRead("bad-count-cursor"),
      "bad-count-cursor",
    ),
  );
  assert.match(html, /data-product-count="">0 products/);
  assert.equal(countCalls.length, endCursor ? 2 : 1);
}

// The catalog preview uses Shopify facets plus a complete membership scan.
let catalogFacets = [
  baseFacets[0],
  {
    ...baseFacets[2],
    values: [{ ...baseFacets[2].values[0], input: '{"price":{"max":499}}' }],
  },
  {
    id: "vendor",
    label: "Vendor",
    type: "LIST",
    values: [
      {
        id: "soundx",
        label: "SOUNDX",
        count: 32,
        input: '{"productVendor":"SOUNDX"}',
      },
    ],
  },
  {
    id: "finish",
    label: "Finish",
    type: "LIST",
    values: [
      {
        id: "onyx",
        label: "Onyx",
        count: 18,
        input: '{"variantOption":{"name":"Finish","value":"Onyx"}}',
      },
    ],
  },
  baseFacets[1],
  baseFacets[3],
  ...technicalFacets,
];
catalogFacetResponse = () => ({
  data: {
    search: { productFilters: catalogFacets },
    localization: { country: { currency: { isoCode: "USD" } } },
    priceBounds: {
      productFilters: [
        { type: "PRICE_RANGE", values: [{ input: '{"price":{"max":299}}' }] },
      ],
    },
  },
});
let catalogMembers = stockMatches.slice(0, 18);
let matchingNodes = catalogMembers.map(({ id, availableForSale }) => ({
  __typename: "Product",
  id,
  availableForSale,
}));
function searchPage(nodes, totalCount, hasNextPage = false, endCursor = null) {
  return {
    data: {
      search: { nodes, totalCount, pageInfo: { hasNextPage, endCursor } },
    },
  };
}
catalogMatchResponse = ({ after }) =>
  after
    ? searchPage(matchingNodes.slice(7).reverse(), 18)
    : searchPage(matchingNodes.slice(0, 8).reverse(), 18, true, "members-next");
let membershipQuery = catalogMembers
  .map(({ id }) => id.split("/").at(-1))
  .sort()
  .map((id) => `id:${id}`)
  .join(" OR ");
let highToLow = [...catalogMembers].reverse();
let filterPreview = {
  isPreviewMode: "true",
  sectionType: section.type,
  campaign: ["one", "two"],
  "filter.v.option.Finish": "Onyx",
  "filter.v.price.gte": "020.00",
  "filter.p.tag": "unsupported",
  sort_by: "price-descending",
};
let filterVariables = {
  first: 16,
  sortKey: "PRICE",
  reverse: true,
  query: membershipQuery,
};
function catalogGridResult(nodes, hasNextPage = false, endCursor = null) {
  return {
    data: { products: { nodes, pageInfo: { hasNextPage, endCursor } } },
  };
}
result = catalogGridResult(
  highToLow.slice(0, 16),
  true,
  "catalog-filter-next=+/",
);
countCalls.length = 0;
catalogMatchCalls.length = 0;
catalogFacetCalls.length = 0;
let filteredCatalog = await resolveRoute(
  AllProductsPage,
  filterPreview,
  filterVariables,
);
let catalogListing = filteredCatalog.props.mainCollection;
assert.deepEqual(
  catalogListing.filters.groups.map(({ label }) => label),
  [baseFacets[0].label, "Price", "Vendor", "Finish"],
);
assert.deepEqual(
  catalogListing.filters.chips.map(({ label }) => label),
  ["20 USD", "Onyx"],
);
assert.equal(catalogListing.filters.groups[3].options[0].checked, true);
assert.equal(catalogListing.filters.groups[1].highestPrice, "$299.00");
assert.deepEqual(catalogListing.filters.hidden, [
  ["isPreviewMode", "true"],
  ["sectionType", section.type],
  ["campaign", "one"],
  ["campaign", "two"],
  ["sort_by", "price-descending"],
]);
let matchingFilters = [
  { price: { min: 20 } },
  { variantOption: { name: "finish", value: "Onyx" } },
];
assert.deepEqual(catalogMatchCalls, [
  { filters: matchingFilters },
  { filters: matchingFilters, after: "members-next" },
]);
assert.deepEqual(catalogFacetCalls, [
  { filters: [matchingFilters[1]], includePriceBounds: true },
]);
assert.deepEqual(countCalls, []);
html = render(filteredCatalog);
assert.match(html, /Showing 16 of 18 products/);
assert.match(
  html,
  /aria-label="Sort by: Price: high to low" title="Sort by: Price: high to low"/,
);
assert.match(html, /name="filter\.v\.option\.Finish"[^>]*checked/);
assert.doesNotMatch(html, /Fixture facet|Aluminum|Midnight/);
assert.deepEqual(
  readStockTitles(html),
  highToLow.slice(0, 16).map(({ title }) => title),
);

let filteredNext = new URL(catalogListing.nextHref, "http://shop.example");
let filterAfter = filteredNext.searchParams.get("after");
assert.equal(filterAfter, "catalog-filter-next=+/");
result = catalogGridResult(highToLow.slice(16));
let nextCatalog = (search) =>
  readNextListing(
    new Request(`http://shop.example/api/main-collection/products?${search}`),
    { params: Promise.resolve({ listing: ["products"] }) },
  );
calls.length = 0;
next = await nextCatalog(filteredNext.searchParams);
assert.equal(next.status, 200);
assert.deepEqual(calls, [{ ...filterVariables, after: filterAfter }]);
appended = await next.json();
assert.deepEqual(
  appended.products.map(({ id }) => id),
  highToLow.slice(16).map(({ id }) => id),
);
assert.equal(appended.totalCount, undefined);
assert.equal(appended.nextHref, undefined);
let filteredTail = await resolveRoute(
  AllProductsPage,
  { ...filterPreview, after: filterAfter, before: "obsolete" },
  { ...filterVariables, after: filterAfter },
);
assert.match(render(filteredTail), /Showing 2 of 18 products/);
for (let href of [
  filteredTail.props.mainCollection.filters.clearHref,
  ...filteredTail.props.mainCollection.filters.chips.map(({ href }) => href),
  ...filteredTail.props.mainCollection.sortOptions.map(({ href }) => href),
]) {
  let params = new URL(href, filteredNext).searchParams;
  assert.equal(params.has("after") || params.has("before"), false);
  assert.deepEqual(params.getAll("campaign"), ["one", "two"]);
}
assert.equal(
  new URL(
    filteredTail.props.mainCollection.filters.clearHref,
    filteredNext,
  ).searchParams.get("sort_by"),
  "price-descending",
);

result = catalogGridResult(catalogMembers.slice(0, 16), true, "ascending-next");
html = render(
  await resolveRoute(
    AllProductsPage,
    {
      ...filterPreview,
      "filter.v.option.Finish": undefined,
      "filter.v.option.finish": ["Onyx", "Onyx"],
      "filter.v.price.gte": "20",
      sort_by: "price-ascending",
    },
    { ...filterVariables, reverse: false },
  ),
);
assert.match(
  html,
  /aria-label="Sort by: Price: low to high" title="Sort by: Price: low to high"/,
);
assert.equal(catalogMatchCalls.length, 2);
assert.equal(catalogFacetCalls.length, 1);
assert.deepEqual(countCalls, []);
for (let [sort_by, sortKey, reverse] of [
  ["best-selling", "BEST_SELLING", false],
  ["created-descending", "CREATED_AT", true],
]) {
  await resolveRoute(
    AllProductsPage,
    { ...filterPreview, sort_by },
    { first: 16, sortKey, reverse, query: membershipQuery },
  );
}
assert.equal(catalogMatchCalls.length, 2);
assert.equal(catalogFacetCalls.length, 1);

catalogMatchResponse = () =>
  searchPage(
    [
      { __typename: "Product", id: first.id, availableForSale: true },
      { __typename: "Product", id: second.id, availableForSale: false },
    ],
    2,
  );
result = catalogGridResult([second]);
html = render(
  await resolveRoute(
    AllProductsPage,
    { "filter.v.availability": "0", "filter.p.vendor": "SOUNDX" },
    { first: 16, query: "id:22" },
  ),
);
assert.match(html, /Showing 1 of 1 products/);
assert.doesNotMatch(html, /First speaker/);
assert.deepEqual(catalogMatchCalls.at(-1).filters, [
  { available: false },
  { productVendor: "SOUNDX" },
]);

catalogMatchResponse = () => searchPage([], 0);
html = render(
  await resolveRoute(AllProductsPage, { "filter.v.option.finish": "None" }, []),
);
assert.match(html, /Showing 0 of 0 products/);
assert.match(html, /No products match your filters\./);
assert.doesNotMatch(html, /No products in the catalog|Could not load catalog/);

for (let [index, response] of [
  () =>
    searchPage(
      [{ ...matchingNodes[0], id: "gid://shopify/Product/1 OR id:2" }],
      1,
    ),
  () => searchPage([{ __typename: "Product", availableForSale: false }], 1),
  () => searchPage([{ ...matchingNodes[0], availableForSale: undefined }], 1),
  () => searchPage(matchingNodes.slice(0, 1), 2, true),
  ({ after }) =>
    searchPage(
      matchingNodes.slice(after ? 1 : 0, after ? 2 : 1),
      3,
      true,
      "repeat",
    ),
  () => searchPage(matchingNodes.slice(0, 1), 2),
  () => searchPage(matchingNodes.slice(0, 1), 1_000),
  () => ({ ...searchPage([], 0), errors: [{ message: "Partial search" }] }),
].entries()) {
  catalogMatchResponse = response;
  let filters = { "filter.v.option.finish": `Invalid ${index}` };
  html = render(await resolveRoute(AllProductsPage, filters, []));
  assert.match(html, /Could not load catalog products\./);
  assert.doesNotMatch(html, /No products match|Showing 0 of 0|<article\b/);
  assert.equal(
    (await nextCatalog(new URLSearchParams({ ...filters, after: "next" })))
      .status,
    502,
  );
}

// A bad root cursor is also an error, even with valid cached membership.
result = catalogGridResult(highToLow.slice(0, 16), true, filterAfter);
assert.equal((await nextCatalog(filteredNext.searchParams)).status, 502);
result = catalogGridResult([first]);
assert.equal((await nextCatalog(filteredNext.searchParams)).status, 502);

// The unfiltered root catalog stays usable when facet metadata is unavailable.
result = catalogGridResult([first, second]);
let unfilteredCatalog = await catalogRoute();
assert.equal(
  unfilteredCatalog.props.mainCollection.filters.groups[1].highestPrice,
  "$499.00",
);
assert.deepEqual(catalogFacetCalls.at(-1), {
  filters: [],
  includePriceBounds: false,
});
process.env.PUBLIC_STORE_DOMAIN = "soundx-facet-failure.myshopify.com";
catalogFacetResponse = undefined;
countResponse = () => ({
  data: {
    products: {
      nodes: [{ id: first.id }, { id: second.id }],
      pageInfo: { hasNextPage: false },
    },
  },
});
html = render(await catalogRoute());
assert.match(html, /Showing 2 of 2 products/);
assert.match(html, /First speaker/);
assert.doesNotMatch(html, /Could not load catalog products/);
delete process.env.WEAVERSE_PROJECT_ID;

// An explicit market applies to the grid, technical filters, counts, and next page.
process.env.WEAVERSE_PROJECT_ID = projectId;
compose();
let marketQuery = {
  country: "ca",
  language: "fr",
  sort_by: "price-ascending",
  "filter.p.m.soundx_filter.anc": "Has ANC",
  campaign: ["one", "two"],
};
let marketFilters = [technicalFilter("anc", "Has ANC")];
let marketRead = {
  handle: "speakers",
  first: 16,
  includePriceBounds: false,
  includeFilterKeys: false,
  filters: marketFilters,
  sortKey: "PRICE",
  reverse: false,
};
let marketProduct = {
  ...first,
  priceRange: { minVariantPrice: { amount: "41.00", currencyCode: "CAD" } },
};
technicalConfig = { data: { collection: { filterKeys: keysField(["anc"]) } } };
countResponse = () => ({
  data: {
    collection: {
      products: {
        nodes: [{ id: first.id }, { id: second.id }],
        pageInfo: { hasNextPage: false },
      },
    },
  },
});
stockScan = ({ after }) => ({
  data: {
    localization: { country: { currency: { isoCode: "CAD" } } },
    collection: {
      ...collection,
      products: {
        nodes: [marketProduct],
        pageInfo: { hasNextPage: !after, endCursor: after ? null : "next-ca" },
      },
    },
  },
});
let marketElement = await resolveRoute(CollectionPage, marketQuery, [
  { handle: "speakers" },
  marketRead,
]);
let marketListing = marketElement.props.children.props.mainCollection;
assert.equal(marketListing.totalCount, 2);
assert.deepEqual(localeCalls, [
  "CollectionFilterKeys",
  "CollectionProducts",
  "CollectionCountPage",
]);
assert.equal(marketListing.products[0].formattedPrice, "CA$41.00");
assert.equal(
  marketListing.products[0].href,
  "/products/first-speaker?variant=1%2B2&country=CA&language=FR#details",
);
let marketNext = new URL(marketListing.nextHref, "http://shop.example");
let marketSort = new URL(marketListing.sortOptions[0].href, marketNext);
for (let url of [marketNext, marketSort]) {
  assert.equal(url.searchParams.get("country"), "ca");
  assert.equal(url.searchParams.get("language"), "fr");
  assert.deepEqual(url.searchParams.getAll("campaign"), ["one", "two"]);
  assert.equal(url.searchParams.get("filter.p.m.soundx_filter.anc"), "Has ANC");
}
assert.equal(marketNext.searchParams.get("sort_by"), "price-ascending");
assert.equal(marketNext.searchParams.get("after"), "next-ca");
let marketResponse = await nextStock(marketListing.nextHref);
assert.equal(marketResponse.status, 200);
let nextMarket = await marketResponse.json();
assert.equal(nextMarket.products[0]?.href, marketListing.products[0].href);
assert.equal(
  nextMarket.products[0]?.formattedPrice,
  marketListing.products[0].formattedPrice,
);
assert.equal(nextMarket.nextHref, undefined);
assert.deepEqual(localeCalls.slice(3), [
  "CollectionFilterKeys",
  "CollectionProducts",
]);
delete process.env.WEAVERSE_PROJECT_ID;
