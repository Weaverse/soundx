import { mock } from "bun:test";
import assert from "node:assert/strict";

// Each case runs in its own process so SDK/Next mocks cannot leak into other tests.
let scenario = process.argv[2];
let routeCase = scenario.startsWith("route-");
let mode = routeCase ? scenario.slice("route-".length) : scenario;
let headerCalls = 0;
let clientCalls = 0;
let loadCalls = 0;
let connected = false;
let payload = { page: { id: "test-page", items: [] } };

for (let key of [
  "WEAVERSE_PROJECT_ID",
  "WEAVERSE_HOST",
  "WEAVERSE_PUBLIC_API_BASE",
  "PUBLIC_STORE_DOMAIN",
  "PUBLIC_STOREFRONT_API_TOKEN",
]) {
  process.env[key] = "";
}
process.env.WEAVERSE_PROJECT_ID =
  mode === "unconfigured" ? "   " : "test-project";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "synthetic-private-token";

mock.module("server-only", () => ({}));
let navigation = await import("next/navigation");
mock.module("next/navigation", () => ({
  ...navigation,
  notFound: () => {
    throw new Error("TEST_NOT_FOUND");
  },
}));
mock.module("next/server", () => ({
  connection: async () => {
    connected = true;
  },
}));
mock.module("next/headers", () => ({
  headers: async () => {
    headerCalls++;
    if (mode === "headers-error") throw new Error("Synthetic headers failure");
    return new Headers({ host: "shop.example", "x-forwarded-proto": "https" });
  },
}));

if (scenario === "route-image-with-text-preview") {
  let { default: HomePage } = await import("../../src/app/page.tsx");
  let result = await HomePage({
    searchParams: Promise.resolve({
      isPreviewMode: "true",
      sectionType: "image-with-text",
    }),
  });
  let data = result.props.data;
  assert.equal(data.page.id, "weaverse-preview-page");
  assert.equal(data.configs.requestInfo.pathname, "/");
  assert.equal(data.configs.requestInfo.pageType, "INDEX");
  assert.equal(data.configs.sectionType, "image-with-text");
  let promotion = data.page.items.find(
    ({ type }) => type === "image-with-text",
  );
  assert.equal(promotion.data.layout, "tiles");
  assert.equal(promotion.data.useStoryBlocks, true);
  assert.deepEqual(
    promotion.children.map(
      ({ id }) => data.page.items.find((item) => item.id === id).type,
    ),
    [
      "promotions-tiles--item",
      "promotions-tiles--item",
      "promotions-tiles--item",
      "promotions-tiles--item",
      "image-with-text-story",
      "image-with-text-story",
      "image-with-text-story",
    ],
  );
  assert.deepEqual(
    data.page.items
      .filter(({ type }) => type === "image-with-text-image")
      .map(({ data }) => data.desktopImage.url),
    [
      "/sections/image-with-text/terrace-speaker.png",
      "/sections/content-grid/soundbar-dark.png",
      "/sections/image-with-text/headphones-closeup.png",
    ],
  );
  process.exit(0);
}

if (scenario === "preview-cache-boundary") {
  let calls = [];
  globalThis.fetch = async (_input, init) => {
    calls.push({ cache: init.cache, next: init.next });
    return Response.json(payload);
  };
  let { loadWeaversePage } = await import("../../src/lib/weaverse/server.ts");
  delete process.env.VERCEL_ENV;
  let input = { type: "INDEX", pathname: "/" };
  let published = await loadWeaversePage(input);
  assert.equal(published.page.id, "test-page");
  for (let searchParams of [
    { isDesignMode: "true" },
    { __revisionId: "draft" },
    { weaverseProjectId: "draft-project" },
  ]) {
    let preview = await loadWeaversePage({ ...input, searchParams });
    assert.equal(preview.page.id, "test-page");
  }
  process.env.VERCEL_ENV = "preview";
  assert.equal((await loadWeaversePage(input)).page.id, "test-page");
  process.env.VERCEL_ENV = "production";
  assert.equal((await loadWeaversePage(input)).page.id, "test-page");
  let publishedFetch = {
    cache: undefined,
    next: { revalidate: 60, tags: ["weaverse:page"] },
  };
  assert.deepEqual(calls, [
    publishedFetch,
    ...Array.from({ length: 4 }, () => ({
      cache: "no-store",
      next: undefined,
    })),
    publishedFetch,
  ]);
  process.exit(0);
}

let sdk = await import("@weaverse/hydrogen/next/server");

mock.module("@weaverse/hydrogen/next/server", () => ({
  ...sdk,
  createWeaverseNextServerClient: (options) => {
    clientCalls++;
    assert.equal(options.projectId, "test-project");
    assert.equal(options.env.WEAVERSE_PROJECT_ID, "test-project");
    assert.equal(
      Object.hasOwn(options.env, "PRIVATE_STOREFRONT_API_TOKEN"),
      false,
    );
    assert.equal(
      options.requestContext.url,
      routeCase
        ? "https://shop.example/?color=black&color=white"
        : "https://shop.example/products/headphones?color=black&color=white",
    );
    assert.equal(
      options.requestContext.handle,
      routeCase ? undefined : "headphones",
    );
    assert.deepEqual(
      options.components.map((entry) => entry.schema.type),
      [
        "main",
        "main-product",
        "mp--breadcrumb",
        "mp--gallery",
        "mp--details",
        "mp--info",
        "mp--purchase",
        "mp--title",
        "mp--price",
        "mp--summary",
        "mp--availability",
        "mp--specifications",
        "mp--description",
        "mp--variant-picker",
        "mp--add-to-bag",
        "mp--shop-pay",
        "mp--shipping-note",
        "mp--similar-products",
        "customer-reviews",
        "product-demo",
        "product-demo--hero",
        "product-demo--editorial-row",
        "product-demo--specs-strip",
        "product-demo--spec-item",
        "product-demo--features",
        "product-demo--lifestyle",
        "top-collection",
        "text-block",
        "collection-directory",
        "collection-hero",
        "collection-navigation",
        "blog-post",
        "blogs",
        "main-collection",
        "main-collection--toolbar",
        "main-collection--product-grid",
        "ads",
        "ads--banner",
        "testimonials",
        "testimonials--heading",
        "testimonials--item",
        "rich-text",
        "newsletter",
        "newsletter--intro-label",
        "newsletter--heading",
        "newsletter--form",
        "rich-text--heading",
        "rich-text--paragraph",
        "image-banner",
        "image-banner-eyebrow",
        "image-banner-heading",
        "image-banner-description",
        "image-banner-primary-cta",
        "image-banner-secondary-cta",
        "discover-brands",
        "discover-brands-heading",
        "brand-logo",
        "collection-list",
        "collection-list-heading",
        "collection-list-view-all",
        "collection-list-eyebrow",
        "collection-list-item",
        "collection",
        "collection-heading",
        "collection-view-all",
        "collection-banner",
        "collection-tab",
        "video",
        "video-content",
        "video-subheading",
        "video-heading",
        "video-paragraph",
        "video-button",
        "comparison",
        "comparison--section-heading",
        "comparison--intro",
        "comparison--product",
        "comparison--row",
        "comparison-product",
        "comparison-row",
        "contact-cta",
        "contact-form",
        "contact-form-heading",
        "contact-form-paragraph",
        "form-field",
        "contact-form-submit",
        "contact-page-form",
        "content-grid",
        "content-grid-heading",
        "content-grid-link",
        "content-grid-item",
        "image-hotspot",
        "image-hotspot-heading",
        "image-hotspot-item",
        "image-with-text",
        "image-with-text-story",
        "image-with-text-image",
        "image-with-text-subheading",
        "image-with-text-heading",
        "image-with-text-paragraph",
        "image-with-text-button",
        "image-with-text-split",
        "image-with-text-split--subheading",
        "image-with-text-split--heading",
        "image-with-text-split--paragraph",
        "image-with-text-split--button",
        "image-with-text-split--image",
        "accordion",
        "accordion-item",
        "accordion-description",
        "accordion-button",
        "countdown",
        "countdown--heading",
        "countdown--timer",
        "countdown--paragraph",
        "countdown--button",
        "articles",
        "article-item",
        "articles--heading",
        "articles--view-all",
        "articles--item",
        "highlight",
        "highlight--heading",
        "highlight--label",
        "highlight-technology",
        "highlight-benefit",
        "slideshow",
        "slideshow-slide",
        "slideshow-eyebrow",
        "slideshow-heading",
        "slideshow-description",
        "slideshow-button",
        "featured-product",
        "featured-product--shipping",
        "featured-product-shipping",
        "featured-product--heading",
        "featured-product-heading",
        "featured-product--description",
        "featured-product-description",
        "featured-product--shop-now",
        "featured-product-shop-now",
        "featured-product--note",
        "featured-product-note",
        "featured-product--image",
        "featured-product-image",
        "featured-product-spec-group",
        "featured-product-spec-row",
        "collection-showcase",
        "collection-showcase--banner",
        "product-slider",
        "product-slider--banner",
        "product-slider--banner-eyebrow",
        "product-slider--banner-heading",
        "product-slider--product",
        "promotions-tiles",
        "promotions-tiles--item",
        "insta",
        "insta--heading",
        "insta--follow-link",
        "insta--item",
        "page-heading",
        "map",
        "map--heading",
        "map--address",
        "map--opening-hours",
        "map--directions",
        "scrolling-text",
        "scrolling-text--phrase",
        "scrolling-text--icon-item",
        "faq",
        "faq--heading",
        "faq--description",
        "faq--support",
        "faq--item",
      ],
    );
    assert.equal(
      options.components.find(
        ({ schema }) => schema.type === "promotions-tiles",
      ).schema.enabled,
      false,
    );
    for (let [type, loader] of [
      ["insta", undefined],
      ["insta--heading", undefined],
      ["insta--follow-link", undefined],
      ["insta--item", undefined],
      ["scrolling-text", undefined],
      ["scrolling-text--phrase", undefined],
      ["scrolling-text--icon-item", undefined],
      ["faq", undefined],
      ["faq--heading", undefined],
      ["faq--description", undefined],
      ["faq--support", undefined],
      ["faq--item", undefined],
      ["testimonials", undefined],
      ["testimonials--heading", undefined],
      ["testimonials--item", undefined],
      ["rich-text", undefined],
      ["rich-text--heading", undefined],
      ["rich-text--paragraph", undefined],
      ["newsletter", undefined],
      ["newsletter--intro-label", undefined],
      ["newsletter--heading", undefined],
      ["newsletter--form", undefined],
      ["collection-directory", undefined],
      ["collection-navigation", undefined],
      ["blog-post", undefined],
      ["blogs", undefined],
      ["ads", undefined],
      ["ads--banner", loadAdsBanner],
      ["collection", loadCollection],
      ["collection-tab", loadCollectionTab],
      ["comparison", loadComparison],
      ["comparison--product", loadComparisonProduct],
      ["comparison-product", loadComparisonProduct],
      ["image-hotspot-item", loadImageHotspotItem],
      ["article-item", loadArticleItem],
      ["articles--item", loadArticleItem],
      ["featured-product", loadFeaturedProduct],
      ["collection-showcase", loadCollectionShowcase],
      ["collection-showcase--banner", undefined],
      ["product-slider", loadProductSlider],
      ["product-slider--product", loadProductSliderProduct],
    ]) {
      let entry = options.components.find(
        (component) => component.schema.type === type,
      );
      assert.equal(entry.loader, loader);
      assert.equal(entry.default(), null);
    }
    if (mode === "client-error") throw new Error("Synthetic client failure");
    return {
      loadPage: async (input) => {
        if (routeCase)
          assert.ok(
            connected,
            "Homepage must wait for a request before running loaders",
          );
        loadCalls++;
        assert.deepEqual(input, {
          type: routeCase ? "INDEX" : "PRODUCT",
          handle: routeCase ? undefined : "headphones",
          cache: {
            revalidate: 60,
            tags: ["weaverse:page"],
          },
        });
        if (mode === "load-error") throw new Error("Synthetic fetch failure");
        if (mode === "missing") return null;
        if (mode === "fallback-page") {
          return { page: { id: "fallback_page_test", items: [] } };
        }
        if (mode === "undefined") return undefined;
        return payload;
      },
    };
  },
}));

let { loadAdsBanner } = await import("../../src/sections/ads/loader.ts");
let { loadCollection, loadCollectionTab } = await import(
  "../../src/sections/collection/loader.ts"
);
let { loadComparison, loadComparisonProduct } = await import(
  "../../src/sections/comparison/loader.ts"
);
let { loadImageHotspotItem } = await import(
  "../../src/sections/image-hotspot/loader.ts"
);
let { loadArticleItem } = await import("../../src/sections/articles/loader.ts");
let { loadFeaturedProduct } = await import(
  "../../src/sections/featured-product/loader.ts"
);
let { loadCollectionShowcase, loadProductSlider, loadProductSliderProduct } =
  await import("../../src/sections/product-slider/loader.ts");
let { loadWeaversePage } = await import("../../src/lib/weaverse/server.ts");
if (routeCase) {
  let { default: HomePage } = await import("../../src/app/page.tsx");
  let { WeaversePage } = await import("../../src/lib/weaverse/page.tsx");
  let props = { searchParams: Promise.resolve({ color: ["black", "white"] }) };
  if (mode === "success") {
    let result = await HomePage(props);
    assert.equal(result.type, WeaversePage);
    assert.equal(result.props.data, payload);
    assert.equal(result.props.projectId, "test-project");
    assert.equal(loadCalls, 1);
  } else {
    await assert.rejects(() => HomePage(props), /TEST_NOT_FOUND/);
    assert.equal(loadCalls, mode === "unconfigured" ? 0 : 1);
  }
  process.exit(0);
}
let data = await loadWeaversePage({
  type: "PRODUCT",
  handle: "headphones",
  pathname: "/products/headphones",
  searchParams: { color: ["black", "white"] },
});

assert.equal(data, scenario === "success" ? payload : null);
assert.equal(headerCalls, scenario === "unconfigured" ? 0 : 1);
assert.equal(
  clientCalls,
  ["unconfigured", "headers-error"].includes(scenario) ? 0 : 1,
);
assert.equal(
  loadCalls,
  ["unconfigured", "headers-error", "client-error"].includes(scenario) ? 0 : 1,
);
