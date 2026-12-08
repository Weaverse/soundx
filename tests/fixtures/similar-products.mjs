import assert from "node:assert/strict";
import { mock } from "bun:test";

let calls = [];
let pages = new Map();
let viewedProduct;
let catalog = new Map();
let hydratedIds;

mock.module("server-only", () => ({}));
mock.module("../../src/lib/storefront/shopify/client.ts", () => ({
  createShopifyReadClient: () => ({
    graphql: async (query, { variables }) => {
      if (query.includes("query RecommendationCardNodes")) {
        hydratedIds = variables.ids;
        return {
          data: {
            nodes: variables.ids.toReversed().map((id) => catalog.get(id)),
          },
        };
      }
      if (variables.handle) {
        assert.equal(variables.handle, "viewed");
        assert.match(query, /query SimilarProductSource/);
        return { data: { product: viewedProduct } };
      }
      assert.match(query, /sortKey: ID/);
      calls.push(variables);
      return { data: { products: pages.get(variables.after) } };
    },
  }),
}));

let { readSimilarProducts } = await import(
  "../../src/lib/storefront/shopify/similar-products.ts"
);

function candidate(index, tags = ["SOUNDX"]) {
  let price = { amount: "10", currencyCode: "USD" };
  let variants =
    index === 3 || index === 19
      ? Array.from({ length: 8 }, (_, color) => ({
          id: `gid://shopify/ProductVariant/${index * 10 + color}`,
          selectedOptions: [{ name: "Color", value: `Finish ${color + 1}` }],
          image: null,
          availableForSale: color !== 1,
          quantityAvailable: color === 1 ? 0 : 15,
          price,
          compareAtPrice: { amount: "10499929", currencyCode: "USD" },
        }))
      : [];
  let node = {
    __typename: "Product",
    id: `gid://shopify/Product/${index}`,
    handle: `product-${index}`,
    title: variants.length
      ? `Product ${index} with a long descriptive name for studio headphones and multi-device wireless pairing`
      : `Product ${index}`,
    vendor: "SoundX",
    availableForSale: true,
    totalInventory: 15,
    featuredImage: null,
    images: { nodes: [] },
    options: variants.length
      ? [
          {
            name: "Color",
            optionValues: variants.map((variant) => ({
              name: variant.selectedOptions[0].value,
              swatch: { color: "#262627" },
              firstSelectableVariant: variant,
            })),
          },
        ]
      : [],
    variants: { nodes: variants },
    priceRange: { minVariantPrice: price },
    rating: variants.length
      ? { value: '{"value":"4.5","scale_max":"5"}' }
      : null,
    ratingCount: variants.length ? { value: "123456789012345" } : null,
    tags,
  };
  catalog.set(node.id, node);
  return { id: node.id, tags };
}

function page(nodes, endCursor = null, hasNextPage = false) {
  return { nodes, pageInfo: { endCursor, hasNextPage } };
}

let source = candidate(0, [
  "Headphones",
  'Studio: (A) "mix" \\ live',
  "SOUNDX",
]);
viewedProduct = { ...source, tags: [" "] };
assert.deepEqual(await readSimilarProducts("viewed", 12), []);
assert.deepEqual(calls, []);
viewedProduct = source;

pages.set(
  undefined,
  page(
    [
      source,
      candidate(1, ["soundx"]),
      candidate(1),
      candidate(2, ["SOUNDX accessory"]),
      candidate(3, ["Headphones", "Best_Seller"]),
      candidate(4),
    ],
    "second",
    true,
  ),
);
pages.set(
  "second",
  page([candidate(4), candidate(5), candidate(6), candidate(7), candidate(8)]),
);
let cards = await readSimilarProducts("viewed", 12);
assert.deepEqual(
  cards.map(({ href }) => href),
  [1, 3, 4, 5, 6, 7, 8].map((id) => `/products/product-${id}`),
);
assert.deepEqual(
  cards.filter(({ bestSeller }) => bestSeller).map(({ href }) => href),
  ["/products/product-3"],
);
assert.deepEqual(
  calls.map(({ after }) => after),
  [undefined, "second"],
);
assert.equal(
  calls[0].query,
  String.raw`tag:"Headphones" OR tag:"Studio\: \(A\) \"mix\" \\ live" OR tag:"SOUNDX"`,
);

calls.length = 0;
pages.set(
  "second",
  page(
    Array.from({ length: 13 }, (_, index) => candidate(index + 5)),
    "beyond-old-cap",
    true,
  ),
);
pages.set(
  "beyond-old-cap",
  page([
    candidate(18, ["BestSeller"]), // The badge tag alone does not make this eligible.
    candidate(19, ["soundx", " BestSeller "]),
    candidate(19, ["Headphones", "best-seller"]),
    candidate(20, ["Headphones", "best seller"]),
    candidate(21),
  ]),
);
cards = await readSimilarProducts("viewed", 12);
assert.equal(cards.length, 14);
assert.equal(cards[11].href, "/products/product-13");
assert.deepEqual(
  cards.filter(({ bestSeller }) => bestSeller).map(({ href }) => href),
  ["/products/product-3", "/products/product-19", "/products/product-20"],
);
assert.deepEqual(
  hydratedIds,
  cards.map(({ id }) => id),
);
assert.deepEqual(
  calls.map(({ first, after }) => [first, after]),
  [
    [250, undefined],
    [250, "second"],
    [250, "beyond-old-cap"],
  ],
);

let browserFixture = {
  similarProducts: cards,
  source,
  candidatePages: Object.fromEntries(pages),
  catalog: Object.fromEntries(catalog),
};

// Enough tagged matches makes further candidates irrelevant to either limit.
calls.length = 0;
pages.set(
  undefined,
  page(
    [
      candidate(1),
      candidate(2, ["SOUNDX", "BestSeller"]),
      candidate(3, ["SOUNDX", "best seller"]),
    ],
    "never-read",
    true,
  ),
);
cards = await readSimilarProducts("viewed", 2);
assert.deepEqual(
  cards.map(({ href }) => href),
  ["/products/product-1", "/products/product-2", "/products/product-3"],
);
assert.deepEqual(
  calls.map(({ after }) => after),
  [undefined],
);

pages.set(undefined, page([candidate(1)], "second", true));
pages.set("second", page([candidate(4)], "second", true));
await assert.rejects(
  readSimilarProducts("viewed", 12),
  /Invalid similar products cursor/,
);

if (process.argv.includes("--emit-browser-fixture")) {
  process.stdout.write(JSON.stringify(browserFixture));
}
