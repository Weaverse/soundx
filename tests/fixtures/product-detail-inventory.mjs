import { mock } from "bun:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("server-only", () => ({}));
process.env.PUBLIC_STORE_DOMAIN = "soundx-test.myshopify.com";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "synthetic-private-token";

let replies = new Map();
globalThis.fetch = async (input, init) => {
  let request = new Request(input, init);
  assert.equal(new URL(request.url).hostname, "soundx-test.myshopify.com");
  let { query, variables } = await request.json();
  let operation = /\bquery (ProductDetail\w*)\(/.exec(query)?.[1];
  assert.ok(replies.has(operation), `Unexpected operation: ${operation}`);
  assert.match(query, /@inContext\(country: \$country, language: \$language\)/);
  assert.deepEqual(variables, {
    handle: "quietform",
    country: "US",
    language: "EN",
    ...(operation === "ProductDetail" ? {} : { after: "next" }),
  });
  return Response.json(replies.get(operation));
};

let { readProductDetail } = await import(
  "../../src/lib/storefront/shopify/products.ts"
);
let weaverse = await import("@weaverse/hydrogen/next");
let detail;
mock.module("@weaverse/hydrogen/next", () => ({
  ...weaverse,
  useWeaverse: () => ({ dataContext: { product: detail } }),
  useTranslation: () => ({ t: (key) => key }),
}));
let { ProductPurchase } = await import("../../src/sections/main-product");
let { ProductAddToBag } = await import(
  "../../src/sections/main-product/add-to-bag.tsx"
);

function variant(id, value) {
  return {
    id: `gid://shopify/ProductVariant/${id}`,
    availableForSale: true,
    currentlyNotInStock: false,
    quantityAvailable: null,
    requiresComponents: false,
    selectedOptions: [{ name: "Color", value }],
    price: { amount: "100", currencyCode: "USD" },
    compareAtPrice: null,
    image: null,
  };
}

function page(nodes, endCursor = null) {
  return { nodes, pageInfo: { endCursor, hasNextPage: endCursor !== null } };
}

function inventoryError(path) {
  return {
    message: "Access denied for quantityAvailable field.",
    path: [...path, "quantityAvailable"],
  };
}

let first = variant(1, "Black");
let later = variant(2, "White");
let nodePath = ["product", "variants", "nodes", 0];
let product = {
  handle: "quietform",
  title: "Quietform",
  vendor: "SoundX",
  description: "Headphones",
  summary: "Headphones",
  requiresSellingPlan: false,
  featuredImage: null,
  collections: { nodes: [] },
  options: [
    {
      name: "Color",
      optionValues: ["Black", "White"].map((name) => ({ name, swatch: null })),
    },
  ],
  selectedOrFirstAvailableVariant: first,
  variants: page([first], "next"),
  media: page([], "next"),
};
let initialReply = {
  data: { product },
  errors: [
    inventoryError(["product", "selectedOrFirstAvailableVariant"]),
    inventoryError(nodePath),
  ],
};
let laterReply = {
  data: { product: { variants: page([later]) } },
  errors: [inventoryError(nodePath)],
};
replies.set("ProductDetail", initialReply);
replies.set("ProductDetailVariants", laterReply);

let media = ["black", "white"].map((color) => ({
  __typename: "MediaImage",
  image: {
    url: `https://cdn.shopify.com/s/files/1/0000/0000/files/quietform-${color}-angle-01.png`,
    altText: `Quietform headphones in ${color}`,
    width: 800,
    height: 800,
  },
}));
replies.set("ProductDetailMedia", {
  data: { product: { media: page(media) } },
});

for (let expected of [first, later]) {
  let selection = expected === first ? "" : "Color=White";
  detail = await readProductDetail("quietform", new URLSearchParams(selection));
  assert.equal(detail?.selected?.id, expected.id);
  assert.equal(detail.selected.quantityAvailable, null);
  let expectedImage = expected === first ? media[0].image : media[1].image;
  assert.deepEqual(detail.images, [expectedImage]);
  let html = renderToStaticMarkup(
    createElement(ProductPurchase, {}, createElement(ProductAddToBag)),
  );
  assert.ok(html.includes(`name="merchandiseId" value="${expected.id}"`));
  let submit = /<button[^>]*type="submit"[^>]*>Add to Bag<\/button>/.exec(html);
  assert.ok(submit, html);
  assert.doesNotMatch(submit[0], /\sdisabled=""/);
  let quantity = /<input[^>]*name="quantity"[^>]*>/.exec(html);
  assert.ok(quantity, html);
  assert.doesNotMatch(quantity[0], /\smax=/);
}

for (let [operation, reply, message] of [
  ["ProductDetail", initialReply, /Unable to load the product from Shopify/],
  [
    "ProductDetailVariants",
    laterReply,
    /Unable to load the next Shopify product page/,
  ],
]) {
  for (let failure of [
    {
      ...reply,
      errors: [
        ...reply.errors,
        { message: "Required field failed", path: [...nodePath, "price"] },
      ],
    },
    { ...reply, errors: [{ message: "Query failed without a field path" }] },
    { errors: reply.errors },
    { data: {} },
    { data: { product: null }, errors: reply.errors },
  ]) {
    replies.set(operation, failure);
    await assert.rejects(readProductDetail("quietform"), message);
  }
  replies.set(operation, reply);
}

replies.set("ProductDetail", { data: { product: null } });
assert.equal(await readProductDetail("quietform"), null);
