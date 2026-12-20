import { mock } from "bun:test";
import assert from "node:assert/strict";

mock.module("server-only", () => ({}));
let { canonicalUrl, storefrontMetadata } = await import(
  "../../src/lib/storefront/seo.ts"
);
let { isStudioRequest } = await import("../../src/lib/storefront/indexing.ts");
process.env.VERCEL_URL = "branch-preview.example";
process.env.VERCEL_PROJECT_PRODUCTION_URL = "production.example";
process.env.VERCEL_ENV = "production";
delete process.env.PUBLIC_SITE_URL;

let pathname = "/products/earbuds";
let fallback = {
  pathname,
  title: "Earbuds",
  description: "Product description",
  image: "https://cdn.shopify.com/photo.jpg",
};
for (let search of [
  "",
  "?variant=123&country=VN&language=EN",
  "?sort=latest&after=abc&filter.v.option.color=black&utm_source=ad#grid",
]) {
  let metadata = storefrontMetadata({
    ...fallback,
    pathname: pathname + search,
  });
  assert.deepEqual(metadata.alternates, {
    canonical: "https://production.example/products/earbuds",
  });
  assert.equal(
    metadata.openGraph.url,
    "https://production.example/products/earbuds",
  );
  assert.deepEqual(metadata.robots, { index: true, follow: true });
}

process.env.PUBLIC_SITE_URL = "https://store.example";
let authored = {
  page: {
    seo: {
      title: " Studio title ",
      description: " ",
      canonicalUrl: "/landing?campaign=editorial#spot",
      robots: { index: false },
      openGraph: { title: " Social title ", image: " " },
      twitter: { description: " Social description " },
    },
  },
};
let metadata = storefrontMetadata({ ...fallback, page: authored });
assert.equal(metadata.title, "Studio title");
assert.equal(metadata.description, "Product description");
assert.equal(metadata.openGraph.title, "Social title");
assert.equal(
  metadata.openGraph.url,
  "https://store.example/landing?campaign=editorial",
);
assert.deepEqual(metadata.openGraph.images, [fallback.image]);
assert.equal(metadata.twitter.card, "summary_large_image");
assert.equal(metadata.twitter.description, "Social description");
assert.deepEqual(metadata.robots, { index: false, follow: true });
assert.equal(metadata.alternates.canonical, metadata.openGraph.url);
assert.equal(
  storefrontMetadata({ ...fallback, page: authored, selfCanonical: true })
    .alternates.canonical,
  "https://store.example/products/earbuds",
);
assert.equal(
  canonicalUrl("/about", "https://archive.example/about"),
  "https://archive.example/about",
);
for (let invalid of [
  "javascript:alert(1)",
  "//other.example/about",
  "https://user@other.example/about",
]) {
  assert.equal(canonicalUrl("/about", invalid), "https://store.example/about");
}

for (let search of [
  "isDesignMode=true",
  "isPreviewMode=true",
  "__revisionId=42",
  "weaverseProjectId=draft",
]) {
  assert.equal(isStudioRequest(new URLSearchParams(search)), true);
  let preview = storefrontMetadata({
    ...fallback,
    page: { configs: { requestInfo: { search } } },
  });
  assert.deepEqual(preview.robots, { index: false, follow: false });
  assert.equal(preview.alternates, undefined);
  assert.equal(preview.openGraph.url, undefined);
}
assert.equal(
  isStudioRequest(
    new URLSearchParams(
      "country=VN&language=EN&isDesignMode=false&utm_source=studio",
    ),
  ),
  false,
);
process.env.VERCEL_ENV = "preview";
assert.deepEqual(storefrontMetadata(fallback).robots, {
  index: false,
  follow: false,
});
assert.equal(storefrontMetadata(fallback).alternates, undefined);
process.env.VERCEL_ENV = "production";
assert.equal(
  storefrontMetadata(fallback).alternates.canonical,
  "https://store.example/products/earbuds",
);
assert.equal(storefrontMetadata(fallback).robots.index, true);
