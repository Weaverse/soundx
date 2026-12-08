import assert from "node:assert/strict";
import { mock } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("server-only", () => ({}));
mock.module("../../src/lib/storefront/shopify/articles.ts", () => ({
  readArticleItem: () => assert.fail("URL parsing should not read Shopify"),
}));

Reflect.deleteProperty(URL, "parse");
assert.equal(URL.parse, undefined);

let { tryParseUrl } = await import("../../src/lib/url.ts");
let { storefrontImageUrl } = await import("../../src/lib/storefront/image.ts");
let { formatProductCard } = await import(
  "../../src/lib/storefront/shopify/product-card.ts"
);
let { CollectionProducts } = await import(
  "../../src/sections/collection/products.tsx"
);
let { FeaturedProductPurchase } = await import(
  "../../src/sections/featured-product/purchase.tsx"
);
let { parseArticleUrl } = await import("../../src/sections/articles/loader.ts");

assert.equal(tryParseUrl("/relative"), null);
assert.equal(
  tryParseUrl("/relative", "https://example.com").href,
  "https://example.com/relative",
);
assert.equal(tryParseUrl("https://["), null);
assert.equal(tryParseUrl("/relative", "bad base"), null);
assert.equal(storefrontImageUrl("/relative.jpg", 300), "/relative.jpg");
assert.deepEqual(parseArticleUrl("/en-us/blogs/news/headphones?src=home"), {
  blogHandle: "news",
  articleHandle: "headphones",
});
assert.equal(parseArticleUrl("https://[/blogs/news/headphones"), null);
assert.equal(parseArticleUrl("//example.com/blogs/news/headphones"), null);

let image = {
  url: "https://cdn.shopify.com/roam-pearl-angle-01.webp",
  altText: "Pearl finish",
};
let fallback = { url: "https://cdn.shopify.com/roam-shared.webp" };
let price = { amount: "99.00", currencyCode: "USD" };
let pearl = {
  id: "pearl",
  image: fallback,
  selectedOptions: [{ name: "Finish", value: "Pearl" }],
  price,
  availableForSale: true,
};
let card = formatProductCard({
  id: "roam",
  handle: "roam",
  title: "Roam speaker",
  onlineStoreUrl: "https://shop.example/products/roam",
  featuredImage: image,
  images: { nodes: [{ url: "/relative-angle-01.jpg" }, image] },
  priceRange: { minVariantPrice: price },
  options: [{ name: "Finish", optionValues: [{ name: "Pearl" }] }],
  variants: { nodes: [pearl] },
});
assert.deepEqual(card.colors[0].variant.image, image);
let collection = renderToStaticMarkup(
  createElement(CollectionProducts, { data: { products: [card] } }),
);
assert.match(collection, /roam-pearl-angle-01\.webp\?width=720/);
assert.match(collection, /href="\/products\/roam"/);
assert.doesNotMatch(collection, /href="https:\/\/shop\.example/);

let onyx = {
  id: "onyx",
  image: fallback,
  selectedOptions: [{ name: "Finish", value: "Onyx" }],
};
let purchase = renderToStaticMarkup(
  createElement(FeaturedProductPurchase, {
    product: {
      id: "roam",
      href: card.href,
      title: "Roam speaker",
      initialVariantId: pearl.id,
      images: [fallback, image],
      variants: [onyx, pearl],
      options: [],
    },
    productDetailsLabel: "View details",
  }),
);
assert.match(purchase, /<img[^>]*roam-pearl-angle-01\.webp/);
assert.doesNotMatch(purchase, /<img[^>]*roam-shared\.webp/);
assert.match(purchase, /href="\/products\/roam"[^>]*>View details<\/a>/);
