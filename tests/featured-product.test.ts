import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import { getVariantGallery } from "../src/sections/featured-product/variant-gallery";

const SPEAKER_SPECIFICATIONS = [
  {
    id: "audio",
    title: "Audio",
    items: [
      { id: "driver", key: "driver", label: "Driver", value: "38 mm" },
      { id: "range", key: "range", label: "Range", value: "20 Hz" },
    ],
  },
  {
    id: "power",
    title: "Power",
    items: [{ id: "input", key: "input", label: "Input", value: "USB-C" }],
  },
];

function renderFeaturedProduct(data: WeaverseNextLoaderData) {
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
      createElement(WeaversePage, {
        projectId: "featured-product-test",
        data,
      }),
    ),
  );
}

function renderSpecifications(
  authoredImage?: string,
  specifications = SPEAKER_SPECIFICATIONS,
  handle = "speaker",
  settings: Record<string, unknown> = {},
) {
  return renderFeaturedProduct({
    page: {
      id: "page",
      rootId: "hero",
      items: [
        {
          id: "hero",
          type: "featured-product",
          data: {
            layout: "specifications",
            product: { handle },
            heading: "Explore the details",
            shopNowLabel: "Shop Now",
            specificationsNote: "Warranty included",
            ...settings,
          },
          loaderData: {
            layout: "specifications",
            id: handle,
            handle,
            title: handle === "speaker" ? "Speaker" : "Headphones",
            formattedPrice: "$249.00",
            href: `/products/${handle}`,
            images: [{ url: `/shopify-${handle}.jpg`, altText: handle }],
            rating: { value: 4.5, count: 12 },
            specifications,
          },
          children: [{ id: "group" }, { id: "photo" }],
        },
        {
          id: "group",
          type: "featured-product-spec-group",
          data: { heading: "Saved Studio group" },
          children: [{ id: "row" }],
        },
        {
          id: "row",
          type: "featured-product-spec-row",
          data: { label: "Saved Studio row", value: "40 mm" },
        },
        {
          id: "photo",
          type: "featured-product-image",
          data: { image: authoredImage ? { url: authoredImage } : null },
        },
      ],
    },
  });
}

async function featuredProductPreview() {
  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
      loader: async () => {
        throw new Error(
          "The synthetic Featured Product preview needs no loader",
        );
      },
    })),
    projectId: "featured-product-test",
    requestContext: { isPreviewMode: true, sectionType: "featured-product" },
    fetch: async () => {
      throw new Error(
        "The synthetic Featured Product preview needs no service",
      );
    },
  }).loadPage();
  assert.ok(data);
  let section = data.page.items.find(({ type }) => type === "featured-product");
  assert.ok(section);
  let blocks = (section.children ?? []).map(({ id }) => {
    let item = data.page.items.find((candidate) => candidate.id === id);
    assert.ok(item);
    return item;
  });
  return { data, section, blocks };
}

test("Featured Product Section Preview builds five direct singleton blocks from registered schemas", async () => {
  let { data, section, blocks } = await featuredProductPreview();
  assert.deepEqual(section.data, {
    layout: "purchase",
    product: null,
    useContentBlocks: true,
  });
  assert.equal(section.loaderData, undefined);
  let expected = [
    ["featured-product--shipping", "Purchase · Free Shipping"],
    ["featured-product--heading", "Specifications · Heading"],
    ["featured-product--description", "Specifications · Description"],
    ["featured-product--shop-now", "Specifications · Shop Now"],
    ["featured-product--note", "Specifications · Note"],
  ];
  assert.deepEqual(
    blocks.map(({ type }) => type),
    expected.map(([type]) => type),
  );
  let rootSchema = SECTION_SCHEMAS.find(({ type }) => type === section.type);
  assert.ok(rootSchema);
  assert.deepEqual(rootSchema.childTypes, [
    ...expected.map(([type]) => type),
    "featured-product--image",
  ]);
  let rootInputs = rootSchema.settings?.flatMap(({ inputs }) => inputs) ?? [];
  assert.equal(
    rootInputs.find(({ name }) => name === "useContentBlocks")?.defaultValue,
    false,
  );
  assert.equal(
    rootInputs.find(({ name }) => name === "layout")?.shouldRevalidate,
    true,
  );
  let legacyFields = [
    "shippingMessage",
    "heading",
    "description",
    "shopNowLabel",
    "specificationsNote",
  ];
  for (let [index, [type, title]] of expected.entries()) {
    let schema = SECTION_SCHEMAS.find((entry) => entry.type === type);
    assert.ok(schema);
    assert.equal(schema.title, title);
    assert.equal(schema.limit, 1);
    let fields = schema.settings?.flatMap(({ inputs }) => inputs) ?? [];
    assert.deepEqual(blocks[index].children, []);
    assert.deepEqual(
      blocks[index].data,
      Object.fromEntries(
        fields.map(({ name, defaultValue }) => [name, defaultValue]),
      ),
    );
    assert.equal(
      fields[0].defaultValue,
      rootInputs.find(({ name }) => name === legacyFields[index])?.defaultValue,
    );
    if (type === "featured-product--shop-now") assert.equal(fields.length, 1);
  }
  assert.equal(data.configs?.isPreviewMode, true);
  assert.notEqual(data.configs?.isDesignMode, true);
});

test("Featured Product renders actual blocks in both editor modes and keeps selection and deletions across layout switches", async () => {
  let { data, section, blocks } = await featuredProductPreview();
  let [shipping, heading, description, shopNow, note] = blocks;
  let originalChildren = structuredClone(section.children);
  let identity = (id: string) => new RegExp(`data-wv-id="${id}"`);

  for (let isDesignMode of [false, true]) {
    data.configs = {
      ...data.configs,
      isDesignMode,
      isPreviewMode: !isDesignMode,
    };
    section.data = { ...section.data, layout: "purchase" };
    let purchase = renderFeaturedProduct(data);
    assert.match(purchase, /data-featured-layout="purchase"/);
    assert.match(purchase, /purchase-front\.png/);
    assert.match(purchase, /purchase-side\.png/);
    assert.match(purchase, /<button[^>]*disabled=""[^>]*>Add to Bag<\/button>/);
    assert.match(purchase, identity(shipping.id));
    assert.doesNotMatch(purchase, identity(heading.id));

    section.data = { ...section.data, layout: "specifications" };
    let specs = renderFeaturedProduct(data);
    assert.match(specs, /data-featured-layout="specifications"/);
    assert.match(specs, /specifications\.png/);
    assert.match(
      specs,
      /<h2[^>]*text-heading-h4[^>]*>Product Specifications<\/h2>/,
    );
    for (let block of [heading, description, shopNow, note]) {
      assert.match(specs, identity(block.id));
    }
    assert.match(
      specs,
      new RegExp(
        `<button[^>]*data-wv-id="${shopNow.id}"[^>]*disabled=""[^>]*>Shop Now</button>`,
      ),
    );
    assert.doesNotMatch(
      specs,
      /<dl>|<a\b|<h3>|soundx-featured-price|Add to Bag/,
    );
    assert.doesNotMatch(specs, identity(shipping.id));
    assert.deepEqual(section.children, originalChildren);
  }

  section.children = originalChildren?.filter(({ id }) => id !== heading.id);
  assert.doesNotMatch(renderFeaturedProduct(data), /Product Specifications/);
  section.children = [];
  let empty = renderFeaturedProduct(data);
  assert.doesNotMatch(
    empty,
    /Product Specifications|Shop Now|manufacturer warranty/,
  );
  section.data = { ...section.data, layout: "purchase" };
  assert.doesNotMatch(renderFeaturedProduct(data), /Free shipping on orders/);

  data.configs = { ...data.configs, isDesignMode: false, isPreviewMode: false };
  let storefront = renderFeaturedProduct(data);
  assert.match(storefront, /data-featured-layout="purchase" hidden=""/);
  assert.doesNotMatch(storefront, /purchase-front|Add to Bag/);
});

test("Featured Product renders saved single-dash blocks and mixed galleries across layout changes", async () => {
  let { data, section, blocks } = await featuredProductPreview();
  let [shipping, heading, description, shopNow, note] = blocks;
  data.configs = { ...data.configs, isPreviewMode: false, isDesignMode: true };
  for (let [block, type, settings] of [
    [shipping, "featured-product-shipping", { content: "Saved shipping" }],
    [heading, "featured-product-heading", { content: "Saved heading" }],
    [
      description,
      "featured-product-description",
      { content: "Saved description" },
    ],
    [shopNow, "featured-product-shop-now", { label: "Saved CTA" }],
    [note, "featured-product-note", { content: "Saved note" }],
  ] as const) {
    block.type = type;
    block.data = { ...block.data, ...settings };
  }
  data.page.items.push(
    {
      id: "old-photo",
      type: "featured-product-image",
      data: { image: { url: "/old-photo.jpg" } },
    },
    {
      id: "new-photo",
      type: "featured-product--image",
      data: { image: { url: "/new-photo.jpg" } },
    },
    {
      id: "new-heading",
      type: "featured-product--heading",
      data: { content: "Second heading" },
    },
  );
  section.children = [
    { id: "new-photo" },
    { id: heading.id },
    { id: note.id },
    { id: "old-photo" },
    { id: "new-heading" },
    { id: shipping.id },
    { id: shopNow.id },
    { id: description.id },
  ];
  let savedChildren = structuredClone(section.children);
  let savedItems = structuredClone(
    data.page.items.filter(({ id }) => id !== section.id),
  );

  for (let layout of [
    "purchase",
    "specifications",
    "purchase",
    "specifications",
  ]) {
    section.data = { ...section.data, layout };
    let html = renderFeaturedProduct(data);
    if (layout === "purchase") {
      assert.match(
        html,
        new RegExp(`data-wv-id="${shipping.id}"[^>]*>.*Saved shipping`),
      );
      assert.doesNotMatch(html, /Saved heading|old-photo|new-photo/);
    } else {
      for (let [block, copy] of [
        [heading, "Saved heading"],
        [description, "Saved description"],
        [shopNow, "Saved CTA"],
        [note, "Saved note"],
      ] as const) {
        assert.match(
          html,
          new RegExp(`data-wv-id="${block.id}"[^>]*>.*${copy}`),
        );
      }
      assert.match(
        html,
        /data-wv-id="new-photo"[^>]*>.*new-photo\.jpg.*data-wv-id="old-photo"[^>]*>.*old-photo\.jpg/,
      );
      assert.doesNotMatch(html, /Second heading|Saved shipping/);
    }
    assert.deepEqual(section.children, savedChildren);
    assert.deepEqual(
      data.page.items.filter(({ id }) => id !== section.id),
      savedItems,
    );
  }

  section.children = savedChildren.filter(
    ({ id }) => id !== heading.id && id !== "new-heading" && id !== shipping.id,
  );
  assert.doesNotMatch(
    renderFeaturedProduct(data),
    /Saved heading|Second heading|Product Specifications/,
  );
  section.data = { ...section.data, layout: "purchase" };
  assert.doesNotMatch(
    renderFeaturedProduct(data),
    /Saved shipping|Free shipping on orders/,
  );
});

test("Featured Product applies heading levels and links the authored CTA to the local PDP", async () => {
  let { data, section, blocks } = await featuredProductPreview();
  let [, heading, , shopNow] = blocks;
  section.data = {
    ...section.data,
    layout: "specifications",
    product: { handle: "headphones" },
  };
  section.loaderData = {
    layout: "specifications",
    id: "headphones",
    handle: "headphones",
    title: "Headphones",
    formattedPrice: "$249.00",
    href: "/products/headphones",
    images: [{ url: "/shopify-headphones.jpg" }],
    specifications: [],
  };
  for (let level of [1, 2, 3, 4, 5, 6]) {
    heading.data = { ...heading.data, headingLevel: `h${level}` };
    let html = renderFeaturedProduct(data);
    assert.match(
      html,
      new RegExp(
        `<h${level}[^>]*data-wv-id="${heading.id}"[^>]*text-heading-h${level}[^>]*>Product Specifications</h${level}>`,
      ),
    );
  }
  let html = renderFeaturedProduct(data);
  assert.match(
    html,
    new RegExp(
      `<a[^>]*data-wv-id="${shopNow.id}"[^>]*href="/products/headphones"[^>]*>Shop Now</a>`,
    ),
  );
  assert.match(
    html,
    /<h3><a href="\/products\/headphones">Headphones<\/a><\/h3><p>\$249\.00<\/p>/,
  );
  assert.doesNotMatch(html, /<dl>/);

  section.data = { ...section.data, layout: "purchase" };
  let pending = renderFeaturedProduct(data);
  assert.match(pending, /data-featured-layout="purchase"/);
  assert.doesNotMatch(pending, /Headphones|Shop Now|shopify-headphones/);
  assert.deepEqual(section.data.product, { handle: "headphones" });

  section.data = {
    ...section.data,
    layout: "specifications",
    product: { handle: "speaker" },
  };
  let selecting = renderFeaturedProduct(data);
  assert.match(selecting, /<button[^>]*disabled=""[^>]*>Shop Now<\/button>/);
  assert.doesNotMatch(selecting, /Headphones|\/products\/headphones/);
});

test("Featured Product keeps authored image order and marks only valid images as gallery overrides", async () => {
  let { data, section } = await featuredProductPreview();
  section.data = { ...section.data, layout: "specifications" };
  let first = {
    id: "first-photo",
    type: "featured-product-image",
    data: { image: { url: "/first.jpg" } },
  };
  let second = {
    id: "second-photo",
    type: "featured-product-image",
    data: { image: { url: "/second.jpg" } },
  };
  data.page.items.push(first, second);
  section.children = [
    ...(section.children ?? []),
    { id: second.id },
    { id: first.id },
  ];
  let html = renderFeaturedProduct(data);
  assert.match(
    html,
    /data-gallery-fallback=""[^>]*>.*specifications\.png.*data-wv-id="second-photo"[^>]*data-gallery-image=""[^>]*>.*second\.jpg.*data-wv-id="first-photo"[^>]*data-gallery-image=""[^>]*>.*first\.jpg/,
  );
  assert.match(html, /<button[^>]*disabled=""[^>]*>Shop Now<\/button>/);
  section.data = { ...section.data, product: { handle: "speaker" } };
  section.loaderData = {
    layout: "specifications",
    id: "speaker",
    handle: "speaker",
    title: "Speaker",
    formattedPrice: "$249.00",
    href: "/products/speaker",
    images: [{ url: "/shopify-speaker.jpg" }],
    specifications: [],
  };
  section.children = section.children.filter(
    ({ id }) => id !== first.id && id !== second.id,
  );
  let fallback = renderFeaturedProduct(data);
  assert.match(
    fallback,
    /data-gallery-fallback=""[^>]*>.*shopify-speaker\.jpg/,
  );
  assert.doesNotMatch(fallback, /first\.jpg|second\.jpg|specifications\.png/);
});

test("Featured Product preserves blank legacy copy and scopes the group title override to the section", () => {
  let blank = renderSpecifications(
    undefined,
    SPEAKER_SPECIFICATIONS,
    "speaker",
    {
      heading: "",
      description: "",
      shopNowLabel: "",
      specificationsNote: "",
      specGroupHeadingColor: "",
    },
  );
  assert.doesNotMatch(
    blank,
    /soundx-featured-header|Shop Now|soundx-featured-note|Saved Studio|--soundx-featured-group-heading-color/,
  );
  assert.match(blank, /<h3>Audio<\/h3><dl>/);

  let colored = renderSpecifications(
    undefined,
    SPEAKER_SPECIFICATIONS,
    "speaker",
    {
      specGroupHeadingColor: "#123456",
    },
  );
  assert.match(
    colored,
    /style="--soundx-featured-group-heading-color:#123456"/,
  );
  assert.match(colored, /<dt>Driver<\/dt><dd>38 mm<\/dd>/);
  assert.match(
    colored,
    /<p class="soundx-featured-note">.*Warranty included<\/span><\/p>/,
  );
});

test("Featured Product puts shipping in the loaded buy area and preserves a blank legacy message", async () => {
  let { data, section, blocks } = await featuredProductPreview();
  section.data = {
    ...section.data,
    product: { handle: "speaker" },
    specGroupHeadingColor: "#123456",
  };
  section.loaderData = {
    layout: "purchase",
    id: "speaker",
    handle: "speaker",
    title: "Speaker",
    href: "/products/speaker",
    images: [{ url: "/shopify-speaker.jpg" }],
    variants: [],
    options: [],
  };
  let html = renderFeaturedProduct(data);
  assert.match(
    html,
    new RegExp(
      `soundx-featured-buy.*<p[^>]*data-wv-id="${blocks[0].id}"[^>]*soundx-featured-shipping`,
    ),
  );
  assert.doesNotMatch(
    html,
    /purchase-front|--soundx-featured-group-heading-color/,
  );
  section.children = [];
  assert.doesNotMatch(renderFeaturedProduct(data), /Free shipping on orders/);
  section.data = {
    ...section.data,
    useContentBlocks: false,
    shippingMessage: "",
  };
  assert.doesNotMatch(
    renderFeaturedProduct(data),
    /Free shipping on orders|soundx-featured-shipping/,
  );
});

test("Featured Product renders Shopify groups and rows in order alongside authored images", async () => {
  let html = await renderSpecifications("/speaker.jpg");
  assert.match(html, /data-wv-id="photo"[^>]*data-gallery-image/);
  assert.match(html, /<h3><a href="\/products\/speaker">Speaker<\/a><\/h3>/);
  assert.match(html, /href="\/products\/speaker"/);
  assert.match(
    html,
    /<h3>Audio<\/h3><dl>.*<dt>Driver<\/dt><dd>38 mm<\/dd>.*<dt>Range<\/dt><dd>20 Hz<\/dd>.*<\/dl>.*<h3>Power<\/h3><dl>.*<dt>Input<\/dt><dd>USB-C<\/dd>/,
  );
  assert.doesNotMatch(html, /Saved Studio|data-wv-id="(?:group|row)"/);
  assert.match(html, /4.5\/5/);
});

test("Featured Product keeps the intro, gallery, summary, CTA and note when specifications are empty", async () => {
  let html = await renderSpecifications(undefined, []);
  assert.match(html, /Explore the details/);
  assert.match(html, /src="\/shopify-speaker.jpg"/);
  assert.match(html, /<h3><a href="\/products\/speaker">Speaker<\/a><\/h3>/);
  assert.match(html, /href="\/products\/speaker"[^>]*>Shop Now/);
  assert.match(html, /Warranty included/);
  assert.doesNotMatch(html, /<dl>|Saved Studio/);
});

test("Featured Product renders specifications for the newly selected product", async () => {
  let html = await renderSpecifications(
    undefined,
    [
      {
        id: "fit",
        title: "Fit",
        items: [
          { id: "style", key: "style", label: "Style", value: "Over-ear" },
        ],
      },
    ],
    "headphones",
  );
  assert.match(html, /<h3><a[^>]*>Headphones<\/a><\/h3>/);
  assert.match(html, /href="\/products\/headphones"/);
  assert.match(html, /<h3>Fit<\/h3><dl>.*<dt>Style<\/dt><dd>Over-ear<\/dd>/);
  assert.doesNotMatch(html, /38 mm|Saved Studio/);
});

test("Featured Product loader follows Shopify references and retains core data on pagination failure", () => {
  execFileSync(
    process.execPath,
    [
      fileURLToPath(
        new URL("./fixtures/featured-product.mjs", import.meta.url),
      ),
    ],
    { stdio: "pipe" },
  );
});

test("Featured Product renders Shopify gallery images when the Studio image is unset", async () => {
  let html = await renderSpecifications();
  assert.match(
    html,
    /data-gallery-fallback=""[^>]*>.*src="\/shopify-speaker.jpg"/,
  );
  assert.match(html, /data-wv-id="photo"[^>]*hidden/);
  assert.doesNotMatch(html, /soundx-featured-thumbnails/);
});

test("Featured Product keeps Pearl images even when its warranty variant points to Onyx", () => {
  let onyx = { url: "https://cdn.shopify.com/roam-onyx-angle-01.webp" };
  let pearl = { url: "https://cdn.shopify.com/roam-pearl-angle-01.webp" };
  let pearlSide = { url: "https://cdn.shopify.com/roam-pearl-angle-02.webp" };
  let entry = (value: string, image: { url: string }) => ({
    selectedOptions: [{ name: "Finish", value }],
    image,
  });
  let incorrect = entry("Pearl", onyx);
  let variants = [entry("Onyx", onyx), entry("Pearl", pearl), incorrect];
  assert.deepEqual(
    getVariantGallery([onyx, pearl, pearlSide], variants, incorrect),
    [pearl, pearlSide],
  );
});

test("Featured Product falls back from unmatched finishes to shared and catalog images in order", () => {
  let shared = { url: "https://cdn.shopify.com/shared.webp" };
  let featured = { url: "https://cdn.shopify.com/featured.webp" };
  let catalog = [{ url: "/catalog-front.jpg" }, { url: "/catalog-side.jpg" }];
  let makeVariant = (value: string, image?: { url: string }) => ({
    selectedOptions: [{ name: "Finish", value }],
    image,
  });
  let pearl = makeVariant("Pearl", shared);
  let onyx = makeVariant("Onyx", shared);
  let moss = makeVariant("Moss");
  let variants = [pearl, onyx, moss];
  for (let variant of [pearl, onyx]) {
    assert.deepEqual(getVariantGallery(catalog, variants, variant, featured), [
      shared,
    ]);
  }
  assert.deepEqual(getVariantGallery(catalog, variants, moss, featured), [
    featured,
  ]);
  assert.deepEqual(getVariantGallery(catalog, variants, moss), catalog);
  assert.deepEqual(getVariantGallery([{ url: " " }], variants, moss), []);
});
