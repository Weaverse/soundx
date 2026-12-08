import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  createWeaverseNextClient,
  generateDataFromSchema,
  type WeaverseNextComponentData,
  type WeaverseNextLoaderData,
} from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WEAVERSE_COMPONENTS } from "../src/lib/weaverse/components";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import { COLLECTION_SHOWCASE_TYPES } from "../src/sections/collection-showcase/schema";
import type { SliderProduct } from "../src/sections/product-slider/loader";
import { PRODUCT_SLIDER_TYPES } from "../src/sections/product-slider/schema";

async function preview(sectionType = PRODUCT_SLIDER_TYPES.root) {
  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: "slider-test",
    requestContext: {
      isPreviewMode: true,
      sectionType,
    },
    fetch: async () => {
      throw new Error("Section previews use the registered presets");
    },
  }).loadPage();
  assert.ok(data);
  return data;
}

function item(data: WeaverseNextLoaderData, type: string) {
  let block = data.page.items.find((entry) => entry.type === type);
  assert.ok(block, `Missing component ${type}`);
  return block;
}

function render(data: WeaverseNextLoaderData) {
  return renderToStaticMarkup(
    createElement(
      AppRouterContext.Provider,
      {
        value: {
          back() {},
          forward() {},
          refresh() {},
          push() {},
          replace() {},
          prefetch() {},
          bfcacheId: "test",
        },
      },
      createElement(WeaversePage, { data, projectId: "slider-test" }),
    ),
  );
}

function identity(block: WeaverseNextComponentData) {
  return `data-wv-id="${block.id}" data-wv-type="${block.type}"`;
}

const FIRST: SliderProduct = {
  id: "1",
  href: "/products/studio-speaker",
  title: "Studio Speaker",
  vendor: "Audio Company",
  availableForSale: false,
  quantityAvailable: 0,
  featuredImage: null,
  formattedPrice: "$99.00",
  formattedCompareAtPrice: "$119.00",
  rating: { value: 4.5, count: 12 },
  colors: undefined,
  bestSeller: false,
};

test("SDK Section Preview materializes the nested banner and a selectable unconfigured card", async () => {
  let data = await preview();
  let root = item(data, PRODUCT_SLIDER_TYPES.root);
  let banner = item(data, PRODUCT_SLIDER_TYPES.banner);
  let eyebrow = item(data, PRODUCT_SLIDER_TYPES.eyebrow);
  let heading = item(data, PRODUCT_SLIDER_TYPES.heading);
  let product = item(data, PRODUCT_SLIDER_TYPES.product);
  assert.deepEqual(root.children, [{ id: banner.id }, { id: product.id }]);
  assert.deepEqual(banner.children, [{ id: eyebrow.id }, { id: heading.id }]);
  assert.equal(product.data?.product, null);

  let html = render(data);
  for (let block of [root, banner, eyebrow, heading, product]) {
    assert.ok(html.includes(identity(block)));
  }
  assert.match(html, /NEW ARRIVALS<\/p>/);
  assert.match(html, /text-heading-h5 md:text-heading-h4[^>]*>Speakers<\/h2>/);
  assert.match(html, /--product-slider-overlay:0\.2/);
  assert.match(html, /\/sections\/image-with-text\/terrace-speaker\.png/);
  assert.match(html, /Portable Speaker<\/h3>/);
  assert.doesNotMatch(
    html,
    /soundx-product-slider-pagination|href="\/products\//,
  );

  data.configs = { ...data.configs, isPreviewMode: false, sectionType: "" };
  data.page.id = "saved-empty-slider";
  html = render(data);
  assert.ok(html.includes(identity(banner)));
  assert.doesNotMatch(html, /soundx-product-slider-panel|Portable Speaker/);

  data.configs.isDesignMode = true;
  html = render(data);
  assert.ok(html.includes(identity(product)));
  assert.match(html, /Portable Speaker/);

  product.data = { product: { handle: "unavailable-product" } };
  product.loaderData = null;
  html = render(data);
  assert.doesNotMatch(html, /soundx-product-slider-panel|Portable Speaker/);
  data.configs.isDesignMode = false;

  banner.children = [];
  root.children = [{ id: banner.id }];
  html = render(data);
  assert.ok(html.includes(identity(banner)));
  assert.doesNotMatch(html, /NEW ARRIVALS|Speakers<|Portable Speaker/);

  root.children = [];
  html = render(data);
  assert.ok(html.includes(identity(root)));
  assert.doesNotMatch(
    html,
    /soundx-product-slider-banner|soundx-product-slider-panel/,
  );
});

test("saved slider orders only loaded products and renders active block identity, configured styles and real card fields", async () => {
  let data = await preview();
  data.configs = { ...data.configs, isPreviewMode: false, sectionType: "" };
  data.page.id = "saved-loaded-slider";
  let root = item(data, PRODUCT_SLIDER_TYPES.root);
  let banner = item(data, PRODUCT_SLIDER_TYPES.banner);
  let blank = item(data, PRODUCT_SLIDER_TYPES.product);
  let first = { id: "first-slide", type: blank.type, loaderData: FIRST };
  let duplicate = {
    id: "duplicate-slide",
    type: blank.type,
    loaderData: { ...FIRST, title: "Bookshelf Speaker", bestSeller: true },
  };
  let invalid = {
    id: "invalid-slide",
    type: blank.type,
    data: { product: { handle: "deleted" } },
    loaderData: null,
  };
  data.page.items.push(first, duplicate, invalid);
  root.data = {
    productHeadingLevel: "h5",
    reviewCountColor: "#123456",
    availabilityColor: "#456789",
  };
  root.children = [banner, blank, invalid, first, duplicate].map(({ id }) => ({
    id,
  }));
  let html = render(data);
  assert.ok(html.includes(identity(first)));
  assert.match(html, /font-heading text-heading-h5[^>]*>Studio Speaker<\/h5>/);
  assert.match(html, /href="\/products\/studio-speaker"/);
  assert.match(html, /<del[^>]*>\$119\.00<\/del>/);
  assert.match(html, /color:#123456[^>]*>\(12\)/);
  assert.match(html, /color:#456789[^>]*>Out of stock/);
  assert.deepEqual(
    [
      ...html.matchAll(/aria-label="Select ([^"]+)" aria-pressed="([^"]+)"/g),
    ].map(([, title, active]) => [title, active]),
    [
      ["Studio Speaker", "true"],
      ["Bookshelf Speaker", "false"],
    ],
  );
  assert.doesNotMatch(
    html,
    /Best Seller|invalid-slide|Portable Speaker|Add to cart/,
  );

  root.data.showBadges = false;
  root.children = [duplicate, banner, invalid, first].map(({ id }) => ({ id }));
  html = render(data);
  assert.ok(html.includes(identity(duplicate)));
  assert.ok(html.indexOf(identity(banner)) < html.indexOf(identity(duplicate)));
  assert.match(
    html,
    /aria-label="Select Bookshelf Speaker" aria-pressed="true"/,
  );
  assert.match(html, /Best Seller/);
});

test("Carousel uses editable content and valid links, with Pager as the legacy fallback", async () => {
  let data = await preview();
  data.configs = { ...data.configs, isPreviewMode: false, sectionType: "" };
  data.page.id = "saved-carousel-content";
  let root = item(data, PRODUCT_SLIDER_TYPES.root);
  let banner = item(data, PRODUCT_SLIDER_TYPES.banner);
  root.data = { layout: "carousel" };

  let html = render(data);
  assert.match(html, /data-layout="carousel"/);
  assert.match(html, /text-heading-h4[^>]*>Time limited sale<\/h2>/);
  assert.match(html, /text-heading-h5[^>]*>Autumn season sale upto 50%<\/h3>/);
  assert.match(html, /The latest styles at the best prices\./);
  assert.match(html, /color:var\(--color-text-inverse\)/);
  assert.match(html, /data-background="gradient"/);
  assert.match(html, /--product-slider-overlay:0\.45/);
  assert.match(
    html,
    /<img[^>]*src="\/sections\/collection-showcase\/banner-diamond\.webp"/,
  );
  assert.doesNotMatch(html, /background-color:|gradient-text/);
  assert.doesNotMatch(html, /<a |<button |View all products|Shop Collection/);
  assert.doesNotMatch(
    html,
    /terrace-speaker|NEW ARRIVALS|>Speakers<|Portable Speaker/,
  );

  root.data = {
    ...root.data,
    heading: "Weekend sale",
    headingLevel: "h1",
    viewAllUrl: "/collections/all?sort=price",
  };
  banner.data = {
    bannerHeading: "Sound offers",
    bannerHeadingLevel: "h4",
    shopUrl: "https://example.com/collections/sound",
    image: { url: "/sections/custom.webp" },
    altText: "A custom photograph",
    overlay: 15,
    backgroundColor: "#E4E3DC",
    textColor: "#262627",
  };
  html = render(data);
  assert.match(html, /text-heading-h1[^>]*>Weekend sale<\/h1>/);
  assert.match(html, /text-heading-h4[^>]*>Sound offers<\/h4>/);
  assert.match(html, /href="\/collections\/all\?sort=price"/);
  assert.match(html, /href="https:\/\/example\.com\/collections\/sound"/);
  assert.match(html, /data-background="image"/);
  assert.match(html, /alt="A custom photograph"/);
  assert.match(html, /color:#262627;background-color:#E4E3DC/);
  assert.match(html, /--product-slider-overlay:0\.15/);

  banner.data.image = null;
  html = render(data);
  assert.match(html, /data-background="solid"/);
  assert.match(html, /color:#262627;background-color:#E4E3DC/);
  assert.doesNotMatch(html, /<img/);

  for (let url of ["", "javascript:alert(1)", "//example.com", "https:///x"]) {
    root.data.viewAllUrl = url;
    banner.data.shopUrl = url;
    html = render(data);
    assert.doesNotMatch(html, /<a |<button |View all products|Shop Collection/);
  }

  root.data = {
    layout: "carousel",
    heading: "",
    viewAllLabel: "",
    viewAllUrl: "/",
  };
  banner.data = {
    image: null,
    bannerHeading: "",
    bannerDescription: "",
    shopLabel: "",
    shopUrl: "/",
  };
  html = render(data);
  assert.doesNotMatch(
    html,
    /<a |<button |<h[1-6]|The latest styles at the best prices/,
  );

  for (let layout of [undefined, "pager", "invalid"]) {
    root.data = { layout, viewAllUrl: "/collections/all" };
    banner.data = undefined;
    html = render(data);
    assert.match(html, /data-layout="pager"/);
    assert.match(html, /NEW ARRIVALS<\/p>/);
    assert.match(html, /Speakers<\/h2>/);
    assert.match(html, /--product-slider-overlay:0\.2/);
    assert.match(html, /terrace-speaker\.png/);
    assert.doesNotMatch(
      html,
      /Time limited sale|soundx-product-slider-carousel-track/,
    );
  }
});

test("an unset Carousel retains the banner and ignores legacy products in storefront and Studio", async () => {
  let data = await preview();
  data.configs = { ...data.configs, isPreviewMode: false, sectionType: "" };
  data.page.id = "saved-carousel-products";
  let root = item(data, PRODUCT_SLIDER_TYPES.root);
  let banner = item(data, PRODUCT_SLIDER_TYPES.banner);
  let legacy = item(data, PRODUCT_SLIDER_TYPES.product);
  legacy.data = { product: { handle: "studio-speaker" } };
  legacy.loaderData = FIRST;
  root.data = { layout: "carousel" };

  let html = render(data);
  assert.ok(html.includes(identity(root)));
  assert.ok(html.includes(identity(banner)));
  assert.doesNotMatch(
    html,
    /Choose a collection|Studio Speaker|Portable Speaker|carousel-track/,
  );

  data.configs.isDesignMode = true;
  html = render(data);
  assert.match(html, /Choose a collection/);
  assert.ok(!html.includes(identity(legacy)));
  assert.doesNotMatch(html, /Studio Speaker|Portable Speaker|carousel-track/);

  root.data.layout = "pager";
  html = render(data);
  assert.ok(html.includes(identity(legacy)));
  assert.match(html, /Studio Speaker/);
  assert.doesNotMatch(html, /Choose a collection|carousel-track/);

  root.data.layout = "carousel";
  root.children = [];
  root.childIds = [banner.id, legacy.id];
  html = render(data);
  assert.ok(html.includes(identity(root)));
  assert.ok(!html.includes(identity(banner)));
  assert.ok(!html.includes(identity(legacy)));
});

test("registered Collection Showcase is PRODUCT body only and previews one owned Banner", async () => {
  let client = createWeaverseNextClient({
    components: WEAVERSE_COMPONENTS,
    projectId: "slider-test",
  });
  let showcase = client.components.find(
    ({ schema }) => schema.type === COLLECTION_SHOWCASE_TYPES.root,
  )?.schema;
  let legacy = client.components.find(
    ({ schema }) => schema.type === PRODUCT_SLIDER_TYPES.root,
  )?.schema;
  assert.ok(showcase && legacy);
  assert.equal(showcase.title, "Collection Showcase");
  let enabled = showcase.enabled;
  assert.equal(typeof enabled, "function");
  if (typeof enabled !== "function") assert.fail("Missing eligibility rule");
  let page = {
    id: "pdp",
    type: "PRODUCT" as const,
    handle: "sale",
    locale: "en-US",
  };
  assert.equal(enabled({ page, group: "body" }), true);
  for (let group of ["header", "footer"] as const) {
    assert.equal(enabled({ page, group }), false);
  }
  for (let type of ["INDEX", "COLLECTION", "ALL_PRODUCTS", "PAGE"] as const) {
    assert.equal(enabled({ page: { ...page, type }, group: "body" }), false);
  }
  assert.equal(legacy.enabled, undefined);
  assert.equal(legacy.enabledOn, undefined);
  assert.ok(
    !legacy.settings?.some(({ inputs }) =>
      inputs.some((input) => "name" in input && input.name === "layout"),
    ),
  );
  assert.deepEqual(showcase.childTypes, [COLLECTION_SHOWCASE_TYPES.banner]);
  assert.ok(!legacy.childTypes?.includes(COLLECTION_SHOWCASE_TYPES.banner));

  let data = await preview(COLLECTION_SHOWCASE_TYPES.root);
  let root = item(data, COLLECTION_SHOWCASE_TYPES.root);
  let banner = item(data, COLLECTION_SHOWCASE_TYPES.banner);
  assert.deepEqual(root.children, [{ id: banner.id }]);
  assert.equal(root.data?.collection, undefined);
  assert.equal(generateDataFromSchema(showcase).showBadges, true);
  assert.equal(root.data?.layout, undefined);
  assert.ok(!banner.children?.length);
  assert.ok(
    !data.page.items.some(({ type }) => type === PRODUCT_SLIDER_TYPES.product),
  );
  let html = render(data);
  assert.ok(html.includes(identity(root)));
  assert.ok(html.includes(identity(banner)));
  assert.match(html, /Choose a collection/);
  assert.match(html, /--product-slider-overlay:0\.45/);
  assert.match(html, /data-background="gradient"/);
  assert.match(
    html,
    /<img[^>]*alt=""[^>]*src="\/sections\/collection-showcase\/banner-diamond\.webp"/,
  );
  assert.doesNotMatch(html, /gradient-text|carousel-track|Portable Speaker/);

  banner.data = {
    bannerHeading: "",
    bannerDescription: "",
    shopLabel: "",
    shopUrl: "/collections/sale",
    textColor: "#123456",
    overlay: 0,
  };
  html = render(data);
  assert.match(html, /data-background="gradient"/);
  assert.match(html, /color:#123456;--product-slider-overlay:0"/);
  assert.doesNotMatch(html, /Autumn season|latest styles|Shop Collection|<a /);

  banner.data.overlay = undefined;
  html = render(data);
  assert.match(html, /color:#123456;--product-slider-overlay:0\.45"/);

  banner.data.backgroundColor = "#E4E3DC";
  html = render(data);
  assert.match(html, /data-background="solid"/);
  assert.match(html, /background-color:#E4E3DC;--product-slider-overlay:0"/);
  assert.doesNotMatch(html, /<img/);

  banner.data = {
    ...banner.data,
    image: { url: "/sections/custom.webp" },
    overlay: 0,
  };
  html = render(data);
  assert.match(html, /data-background="image"/);
  assert.match(html, /background-color:#E4E3DC;--product-slider-overlay:0"/);
  assert.match(html, /<img[^>]*src="\/sections\/custom\.webp"/);
  assert.doesNotMatch(html, /banner-diamond/);

  banner.__hidden = true;
  html = render(data);
  assert.ok(!html.includes(identity(banner)));
  delete banner.__hidden;

  root.childIds = [banner.id];
  root.children = [];
  html = render(data);
  assert.ok(html.includes(identity(root)));
  assert.ok(!html.includes(identity(banner)));
  assert.doesNotMatch(html, /custom\.webp|banner-diamond/);
});

test("Collection Showcase and saved sliders render through the real SDK and listing API", () => {
  execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("./fixtures/product-slider-collection.mjs", import.meta.url),
      ),
    ],
    { stdio: "pipe" },
  );
});
