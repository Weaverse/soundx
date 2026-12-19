import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { WEAVERSE_COMPONENTS } from "../src/lib/weaverse/components";
import { WeaversePage } from "../src/lib/weaverse/page";
import Collection from "../src/sections/collection";
import type { CollectionData } from "../src/sections/collection/products";

function renderCollectionPage(data: WeaverseNextLoaderData) {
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
      createElement(WeaversePage, { projectId: "collection-test", data }),
    ),
  );
}

function renderedTabs(html: string) {
  return Array.from(
    html.matchAll(/<button[^>]*\brole="tab"[^>]*>([^<]+)<\/button>/g),
    ([button, label]) => [label, button.includes('aria-selected="true"')],
  );
}

type CollectionProduct = CollectionData["products"][number];
type ProductFixture = Omit<CollectionProduct, "colors"> &
  Partial<Pick<CollectionProduct, "colors">>;

const SPEAKER = {
  id: "gid://shopify/Product/1",
  href: "/products/bookshelf-speaker",
  title: "Bookshelf Speaker",
  vendor: "SoundX",
  availableForSale: true,
  quantityAvailable: 12,
  featuredImage: { url: "/speaker.png", altText: "Bookshelf Speaker" },
  images: [],
  formattedPrice: "$100.00",
  bestSeller: false,
  rating: undefined,
  sizes: undefined,
} satisfies ProductFixture;

function renderCollectionCards(
  isDesignMode: boolean,
  loaderData?: { title: string; products: ProductFixture[] },
) {
  let html = renderCollectionPage({
    configs: { isDesignMode },
    page: {
      id: "collection-cards",
      rootId: "cards",
      items: [{ id: "cards", type: "collection", data: {}, loaderData }],
    },
  });
  return html.match(/<article\b[^>]*>[\s\S]*?<\/article>/g) ?? [];
}

for (let [mode, isDesignMode] of [
  ["storefront", false],
  ["Studio design", true],
] as const) {
  for (let [scenario, product] of [
    ["empty colors", { ...SPEAKER, colors: [] }],
    [
      "absent colors",
      { ...SPEAKER, id: "gid://shopify/Product/2", title: "Studio Headphones" },
    ],
  ] satisfies [string, ProductFixture][]) {
    test(`Collection swatches omit samples for ${scenario} in ${mode}`, () => {
      let [card] = renderCollectionCards(isDesignMode, {
        title: "Audio",
        products: [product],
      });
      assert.ok(card);
      assert.ok(card.includes(`>${product.title}</`));
      assert.match(card, /href="\/products\/bookshelf-speaker"/);
      assert.doesNotMatch(card, /href="https:\/\/shop\.example/);
      assert.equal(
        /<ul\b|Light grey sample|Dark grey sample/.test(card),
        false,
        "Expected the card to have neither a swatch list nor sample labels",
      );
    });
  }

  test(`Collection swatches render the initial color variant in ${mode}`, () => {
    let product: CollectionProduct = {
      ...SPEAKER,
      colors: [
        {
          label: "Walnut",
          color: "#594032",
          swatchImage: undefined,
          variant: {
            id: "gid://shopify/ProductVariant/1",
            image: { url: "/speaker-walnut.png", altText: "Walnut speaker" },
            gallery: [],
            selectedOptions: [{ name: "Color", value: "Walnut" }],
            availableForSale: false,
            quantityAvailable: 0,
            price: "$120.00",
            compareAtPrice: "$140.00",
          },
        },
        {
          label: "Black",
          color: "#111111",
          swatchImage: undefined,
          variant: {
            id: "gid://shopify/ProductVariant/2",
            image: { url: "/speaker-black.png", altText: "Black speaker" },
            gallery: [],
            selectedOptions: [{ name: "Color", value: "Black" }],
            availableForSale: true,
            quantityAvailable: 12,
            price: "$100.00",
            compareAtPrice: undefined,
          },
        },
      ],
    };
    let [card] = renderCollectionCards(isDesignMode, {
      title: "Audio",
      products: [product],
    });
    assert.ok(card);
    assert.match(
      card,
      /<button[^>]*aria-label="Walnut"[^>]*aria-pressed="true"/,
    );
    assert.match(
      card,
      /<button[^>]*aria-label="Black"[^>]*aria-pressed="false"/,
    );
    assert.match(card, /<img[^>]*src="\/speaker-walnut\.png"/);
    assert.match(card, /<span>\$120\.00<\/span>/);
    assert.match(card, /<del[^>]*>\$140\.00<\/del>/);
    assert.match(card, /<p[^>]*>Out of stock<\/p>/);
    assert.doesNotMatch(card, /Light grey sample|Dark grey sample/);
  });
}

test("Collection swatches keep missing-data cards exclusive to Studio design", () => {
  assert.deepEqual(renderCollectionCards(false), []);
  let cards = renderCollectionCards(true);
  assert.equal(cards.length, 2);
  for (let card of cards) {
    assert.match(card, />Apple Lightning Earpods</);
    assert.doesNotMatch(card, /<a\b/);
    assert.doesNotMatch(card, /<ul\b|Light grey sample|Dark grey sample/);
  }
});

test("Collection preserves Studio identity and renders merchant-authored banner content", () => {
  let image = {
    id: "banner",
    altText: "",
    width: 698,
    height: 390,
    previewSrc: "",
  };

  let html = renderToStaticMarkup(
    createElement(Collection, {
      "data-wv-id": "collection-section",
      "data-wv-type": "collection",
      elementId: "featured",
      dataContext: { internal: true },
      bannerImage: { ...image, url: "https://example.com/desktop.jpg" },
      bannerMobileImage: { ...image, url: "https://example.com/mobile.jpg" },
      bannerHeading: "Featured audio",
      bannerButtonLabel: "Shop Collection",
      bannerButtonUrl: "/collections/audio",
    }),
  );

  assert.match(
    html,
    /<section[^>]*data-wv-id="collection-section"[^>]*id="featured"/,
  );
  assert.match(html, /<source[^>]*srcSet="https:\/\/example.com\/mobile.jpg"/);
  assert.match(html, /<img[^>]*src="https:\/\/example.com\/desktop.jpg"/);
  assert.match(html, /href="\/collections\/audio"[^>]*>Shop Collection/);
  assert.doesNotMatch(html, /dataContext|loaderData/);

  let unlinked = renderToStaticMarkup(
    createElement(Collection, {
      heading: "",
      viewAllLabel: "Saved label",
      viewAllUrl: "",
      bannerImage: null,
      bannerMobileImage: { ...image, url: "https://example.com/mobile.jpg" },
    }),
  );
  assert.match(unlinked, /<header[^>]*><\/header>/);
  assert.match(unlinked, /<img[^>]*src="https:\/\/example.com\/mobile.jpg"/);
  assert.doesNotMatch(unlinked, /Saved label|<source\b/);
});

async function loadCollectionPreview() {
  let client = createWeaverseNextServerClient({
    projectId: "collection-test",
    requestContext: { isPreviewMode: true, sectionType: "collection" },
    components: WEAVERSE_COMPONENTS,
  });
  let data = await client.loadPage();
  assert.ok(data);
  let section = data.page.items.find(({ type }) => type === "collection");
  assert.ok(section?.data);
  return { data, section, settings: section.data };
}

test("Collection preview seeds seven direct blocks without changing its initial banner layout", async () => {
  let { data, section, settings } = await loadCollectionPreview();
  let items = section.children?.map(({ id }) =>
    data.page.items.find((item) => item.id === id),
  );
  assert.deepEqual(
    items?.map((item) => item?.type),
    [
      "collection-heading",
      "collection-view-all",
      "collection-banner",
      "collection-tab",
      "collection-tab",
      "collection-tab",
      "collection-tab",
    ],
  );
  assert.equal(settings.useContentBlocks, true);
  assert.deepEqual(items?.[0]?.data, {
    content: null,
    headingLevel: "design-default",
  });
  assert.deepEqual(items?.[1]?.data, { label: "View all products", url: "" });
  assert.deepEqual(items?.[2]?.data, {
    image: {
      url: "/sections/content-grid/promotion.png",
      width: 1254,
      height: 1254,
    },
    mobileImage: { url: "" },
    heading: "Autumn season sale upto 50%",
    description: "The latest styles at the best prices.",
    buttonLabel: "Shop Collection",
    buttonUrl: "",
    headingLevel: "design-default",
  });

  let banner = renderCollectionPage(data);
  assert.match(banner, /data-layout="banner-grid"/);
  assert.match(
    banner,
    /<h2[^>]*class="[^"]*text-heading-h4[^"]*"[^>]*>Best sellers of the week<\/h2>/,
  );
  assert.match(
    banner,
    /<h3 class="[^"]*text-heading-h5 min-\[1024px\]:text-heading-h3">Autumn season sale upto 50%<\/h3>/,
  );
  assert.doesNotMatch(banner, /View all products|Shop Collection/);
  assert.deepEqual(renderedTabs(banner), []);

  settings.layout = "tabs";
  let tabs = renderCollectionPage(data);
  assert.match(tabs, /<h2[^>]*>New arrivals<\/h2>/);
  assert.deepEqual(renderedTabs(tabs), [
    ["Featured Products", true],
    ["Headphones", false],
    ["Cell Phones", false],
    ["Tablets", false],
  ]);
  let tabItems = data.page.items.filter(
    ({ type }) => type === "collection-tab",
  );
  assert.deepEqual(
    tabItems.map((item) => item.data?.collection),
    [null, null, null, null],
  );
  for (let { id } of tabItems) {
    assert.ok(tabs.includes(`data-wv-id="${id}"`));
  }
});

test("Collection reopens mixed blocks by SDK type and keeps tab IDs and pickers across layout changes", async () => {
  let { data, section, settings } = await loadCollectionPreview();
  let [heading, viewAll, banner, featured, headphones, phones, tablets] =
    section.children ?? [];
  let headingItem = data.page.items.find(({ id }) => id === heading.id);
  let linkItem = data.page.items.find(({ id }) => id === viewAll.id);
  let bannerItem = data.page.items.find(({ id }) => id === banner.id);
  let tabItem = data.page.items.find(({ id }) => id === headphones.id);
  assert.ok(
    headingItem?.data && linkItem?.data && bannerItem?.data && tabItem?.data,
  );
  tabItem.data.collection = { handle: "audio" };
  settings.collection = { handle: "featured" };
  headingItem.data.headingLevel = "h6";
  // Obsolete saved sizes no longer override the selected Heading level.
  headingItem.data.headingSize = "h1";
  delete headingItem.data.content;
  linkItem.data.url = "/collections/all";
  bannerItem.data.headingLevel = "h2";
  delete settings.layout;
  section.children = [
    tablets,
    banner,
    headphones,
    heading,
    phones,
    viewAll,
    featured,
  ];
  let originalIds = section.children.map(({ id }) => id);

  let grid = renderCollectionPage(data);
  assert.match(grid, /data-layout="banner-grid"/);
  assert.match(
    grid,
    new RegExp(
      `<h6[^>]*data-wv-id="${heading.id}"[^>]*text-heading-h6[^>]*>Best sellers of the week</h6>`,
    ),
  );
  assert.match(
    grid,
    new RegExp(`<a[^>]*data-wv-id="${viewAll.id}"[^>]*>View all products</a>`),
  );
  assert.match(
    grid,
    /<h2 class="wrap-break-word font-heading text-heading-h2">Autumn season sale/,
  );

  settings.layout = "split-banner";
  let split = renderCollectionPage(data);
  assert.match(
    split,
    new RegExp(
      `<div[^>]*data-wv-id="${banner.id}"[^>]*soundx-collection-banner`,
    ),
  );
  assert.match(
    split,
    /<h2 class="wrap-break-word font-heading text-heading-h2">Autumn season sale/,
  );
  bannerItem.data.headingLevel = "design-default";
  bannerItem.data.headingSize = "h6";
  assert.match(
    renderCollectionPage(data),
    /<h3 class="wrap-break-word font-heading text-heading-h5 min-\[1024px\]:text-heading-h4">Autumn season sale/,
  );

  settings.layout = "tabs";
  let tabs = renderCollectionPage(data);
  assert.match(tabs, /<h6[^>]*>New arrivals<\/h6>/);
  assert.doesNotMatch(tabs, /soundx-collection-banner|data-has-banner/);
  assert.deepEqual(renderedTabs(tabs), [
    ["Tablets", true],
    ["Headphones", false],
    ["Cell Phones", false],
    ["Featured Products", false],
  ]);
  assert.equal(tabs.match(/role="tabpanel"/g)?.length, 4);
  assert.deepEqual(
    section.children.map(({ id }) => id),
    originalIds,
  );
  assert.deepEqual(tabItem.data.collection, { handle: "audio" });
  assert.deepEqual(settings.collection, { handle: "featured" });
  assert.equal(headingItem.data.content, undefined);
  headingItem.data.content = "";
  assert.doesNotMatch(renderCollectionPage(data), /<h6\b/);
});

test("Collection hides the split pane chrome for hidden and deleted Banner blocks", async () => {
  let { data, section, settings } = await loadCollectionPreview();
  let original = section.children;
  assert.ok(original);
  let bannerId = original[2].id;
  let banner = data.page.items.find(({ id }) => id === bannerId);
  assert.ok(banner?.data);
  data.configs = { ...data.configs, isDesignMode: true };
  settings.layout = "split-banner";
  settings.bannerHeading = "Stale flat banner";
  let split = renderCollectionPage(data);
  assert.match(split, /data-has-banner="true"/);
  assert.match(split, /class="soundx-collection-products" tabindex="0"/i);
  assert.match(split, /<button[^>]*disabled=""[^>]*>Shop Collection<\/button>/);
  assert.match(
    split,
    /<span[^>]*data-wv-type="collection-view-all"[^>]*>View all products<\/span>/,
  );

  banner.data.__hidden = true;
  assert.doesNotMatch(
    renderCollectionPage(data),
    /data-has-banner|soundx-collection-banner|Stale flat banner|tabindex="0"/i,
  );
  banner.data.__hidden = false;
  section.children = original.filter(({ id }) => id !== bannerId);
  assert.doesNotMatch(
    renderCollectionPage(data),
    /data-has-banner|soundx-collection-banner|Stale flat banner|tabindex="0"/i,
  );

  section.children = [];
  section.childIds = original.map(({ id }) => id);
  assert.doesNotMatch(
    renderCollectionPage(data),
    /data-has-banner|soundx-collection-banner|<header/,
  );
  settings.layout = "tabs";
  assert.deepEqual(renderedTabs(renderCollectionPage(data)), []);
  settings.useContentBlocks = false;
  delete section.children;
  assert.equal(renderedTabs(renderCollectionPage(data)).length, 4);

  settings.layout = "split-banner";
  settings.heading = null;
  settings.headingLevel = "h5";
  settings.headingSize = "h1";
  settings.viewAllLabel = "";
  settings.viewAllUrl = null;
  settings.bannerImage = null;
  settings.bannerMobileImage = { url: "" };
  settings.bannerHeading = "Legacy offer";
  settings.bannerHeadingLevel = "h2";
  settings.bannerHeadingSize = "h6";
  settings.bannerDescription = "";
  settings.bannerButtonLabel = null;
  settings.bannerButtonUrl = "";
  let legacy = renderCollectionPage(data);
  assert.match(
    legacy,
    /<h5 class="[^"]*text-heading-h5[^"]*">Best sellers of the week<\/h5>/,
  );
  assert.match(
    legacy,
    /<h2 class="wrap-break-word font-heading text-heading-h2">Legacy offer<\/h2>/,
  );
  assert.match(
    legacy,
    /<img[^>]*url=%2Fsections%2Fcontent-grid%2Fpromotion\.png/,
  );
  assert.doesNotMatch(
    legacy,
    /View all products|Shop Collection|The latest styles/,
  );
  settings.heading = "";
  settings.bannerHeading = null;
  assert.doesNotMatch(
    renderCollectionPage(data),
    /<header|Legacy offer|Best sellers of the week/,
  );

  settings.useContentBlocks = true;
  section.children = original;
  let reopened = renderCollectionPage(data);
  assert.match(reopened, /data-has-banner="true"/);
  assert.match(reopened, /Autumn season sale upto 50%/);
});

test("Switching Collection layouts keeps authored headings and reordered tabs", () => {
  let section = {
    id: "saved-section",
    type: "collection",
    data: {
      layout: "banner-grid",
      heading: "Handpicked sounds",
      collection: { handle: "speakers" },
    },
    children: [{ id: "saved-last" }, { id: "saved-first" }],
  };
  let data = {
    page: {
      id: "saved-collection",
      rootId: section.id,
      items: [
        section,
        {
          id: "saved-first",
          type: "collection-tab",
          data: { label: "Earbuds", collection: { handle: "earbuds" } },
        },
        {
          id: "saved-last",
          type: "collection-tab",
          data: { label: "On sale", collection: { handle: "clearance" } },
        },
      ],
    },
  };
  for (let layout of ["banner-grid", "tabs", "banner-grid", "tabs"]) {
    section.data.layout = layout;
    let html = renderCollectionPage(data);
    assert.match(html, /<h2[^>]*>Handpicked sounds<\/h2>/);
    assert.deepEqual(
      renderedTabs(html),
      layout === "tabs"
        ? [
            ["On sale", true],
            ["Earbuds", false],
          ]
        : [],
    );
  }

  section.data.heading = "";
  assert.doesNotMatch(renderCollectionPage(data), /<h2\b/);
});
