import assert from "node:assert/strict";
import { test } from "node:test";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WeaversePage } from "../src/lib/weaverse/page";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import ImageHotspot from "../src/sections/image-hotspot";
import { IMAGE_HOTSPOT_CONTEXT } from "../src/sections/image-hotspot/context";
import ImageHotspotItem, {
  type HotspotProduct,
} from "../src/sections/image-hotspot/image-hotspot-item";
import { HotspotProductCard } from "../src/sections/image-hotspot/product";

const PRODUCT: HotspotProduct = {
  id: "product",
  href: "/products/speaker",
  title: "Speaker",
  vendor: "SOUNDX",
  availableForSale: true,
  quantityAvailable: 7,
  featuredImage: { url: "/speaker.png", altText: "Speaker" },
  images: [],
  formattedPrice: "$99.00",
  bestSeller: false,
  rating: undefined,
  sizes: undefined,
  colors: [],
};

test("Hotspot preserves Studio identity and independent coordinates without leaking loader settings", () => {
  let html = renderToStaticMarkup(
    createElement(
      IMAGE_HOTSPOT_CONTEXT.Provider,
      {
        value: { activeId: "point", select: () => {} },
      },
      createElement(ImageHotspotItem, {
        "data-wv-id": "point",
        positionX: 20,
        positionY: 80,
        mobilePositionX: 30,
        mobilePositionY: 60,
        loaderData: PRODUCT,
      }),
    ),
  );
  assert.match(html, /<button[^>]*data-wv-id="point"/);
  assert.match(html, /--hotspot-x:20%/);
  assert.match(html, /--hotspot-mobile-x:30%/);
  assert.match(html, /aria-pressed="true"/);
  assert.match(html, /aria-label="Select Speaker"/);
  assert.doesNotMatch(html, /loaderData=|positionX=/);
});

test("Hotspot disables an unconfigured item and bounds its coordinate values", () => {
  let html = renderToStaticMarkup(
    createElement(ImageHotspotItem, {
      "data-wv-id": "empty",
      positionX: 200,
      positionY: -20,
    }),
  );
  assert.match(html, /disabled=""/);
  assert.match(html, /--hotspot-x:100%/);
  assert.match(html, /--hotspot-y:0%/);
});

test("Hotspot layouts preserve the parent identity and use the mobile picture source", () => {
  for (let layout of ["image-only", "product-slider"] as const) {
    let image = {
      id: "image",
      url: "/desktop.png",
      previewSrc: "",
      altText: "Room",
      width: 1440,
      height: 900,
    };
    let html = renderToStaticMarkup(
      createElement(ImageHotspot, {
        "data-wv-id": "scene",
        layout,
        image,
        mobileImage: { ...image, url: "/mobile.png" },
      }),
    );
    assert.match(html, /<section[^>]*data-wv-id="scene"/);
    assert.match(html, /<source[^>]*srcSet="\/mobile.png"/);
    assert.match(
      html,
      /<picture style="position:absolute;inset:0;display:block"/,
    );
    assert.equal(
      html.includes("soundx-image-hotspot-panel"),
      layout === "product-slider",
    );
  }
});

test("Hotspot uses the shared product card and does not invent reviews or quick add", () => {
  let html = renderToStaticMarkup(
    createElement(HotspotProductCard, {
      product: PRODUCT,
      badgeLabel: "Featured",
    }),
  );
  assert.match(html, /href="\/products\/speaker"/);
  assert.match(html, /Featured/);
  assert.match(html, /In stock \(7 units\)/);
  assert.doesNotMatch(html, /\/5|Add to cart|Shop now|Demo/i);
});

function renderHotspotPage(data: WeaverseNextLoaderData) {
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
      createElement(WeaversePage, { projectId: "hotspot-test", data }),
    ),
  );
}

test("Weaverse loaderData reaches the selected hotspot product panel during server rendering", () => {
  let html = renderHotspotPage({
    page: {
      id: "hotspot-page",
      rootId: "scene",
      items: [
        {
          id: "scene",
          type: "image-hotspot",
          children: [{ id: "point" }],
          data: {
            layout: "product-slider",
            showBadge: true,
            badgeLabel: "Featured",
          },
        },
        {
          id: "point",
          type: "image-hotspot-item",
          data: {
            positionX: 25,
            positionY: 75,
            mobilePositionX: 35,
            mobilePositionY: 65,
          },
          loaderData: PRODUCT,
        },
      ],
    },
  });
  assert.match(html, /data-wv-id="scene"/);
  assert.match(html, /data-wv-id="point"/);
  assert.match(html, /href="\/products\/speaker"/);
  assert.match(html, /Featured/);
  assert.match(html, /aria-pressed="true"/);
  assert.match(html, /\/sections\/image-with-text\/speaker\.png/);
});

test("SDK Preview creates three direct blocks and keeps their identities and authored overrides across layouts", async () => {
  let preview = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: "hotspot-test",
    requestContext: { isPreviewMode: true, sectionType: "image-hotspot" },
    fetch: async () => {
      throw new Error("Preview uses the registered presets");
    },
  }).loadPage();
  assert.ok(preview);
  let data = {
    ...preview,
    configs: { ...preview.configs, isPreviewMode: false },
  };
  let section = data.page.items.find(({ type }) => type === "image-hotspot");
  assert.ok(section);
  let children = section.children?.map(({ id }) =>
    data.page.items.find((item) => item.id === id),
  );
  assert.deepEqual(
    children?.map((child) => child?.type),
    ["image-hotspot-heading", "image-hotspot-item", "image-hotspot-item"],
  );
  let [heading, first, second] = children ?? [];
  assert.ok(heading && first && second);
  assert.deepEqual([first.data?.anchorRole, second.data?.anchorRole], [0, 1]);
  assert.deepEqual([first.data?.product, second.data?.product], [null, null]);
  assert.deepEqual(section.data?.image, { url: "" });

  let html = renderHotspotPage(data);
  assert.match(html, /<h2[^>]*text-heading-h4[^>]*>Shop the looks<\/h2>/);
  assert.match(html, /\/sections\/image-with-text\/speaker\.png/);
  assert.match(
    html,
    /--hotspot-x:32\.5%;--hotspot-y:75\.09%;--hotspot-tablet-x:22\.3%;--hotspot-tablet-y:87\.43%;--hotspot-mobile-x:31\.63%;--hotspot-mobile-y:83\.7%/,
  );
  assert.match(
    html,
    /--hotspot-x:73\.56%;--hotspot-y:37\.41%;--hotspot-tablet-x:87\.29%;--hotspot-tablet-y:31\.37%;--hotspot-mobile-x:80\.47%;--hotspot-mobile-y:25\.72%/,
  );
  assert.equal(html.match(/disabled=""/g)?.length, 2);
  assert.doesNotMatch(html, /Apple Lightning Earpods/);

  section.data = { ...section.data, layout: "product-slider" };
  assert.doesNotMatch(renderHotspotPage(data), /Apple Lightning Earpods/);
  let studio = renderHotspotPage({
    ...data,
    configs: { ...data.configs, isDesignMode: true },
  });
  assert.match(studio, /Apple Lightning Earpods/);
  assert.doesNotMatch(studio, /<a\b/);
  section.data = { ...section.data, layout: "image-only" };
  heading.data = { heading: "Edited heading", headingLevel: "h5" };
  html = renderHotspotPage(data);
  assert.match(
    html,
    /<h5[^>]*data-wv-type="image-hotspot-heading"[^>]*text-heading-h5[^>]*>Edited heading<\/h5>/,
  );

  let savedProduct = { id: "gid://shopify/Product/1", handle: "speaker" };
  first.data = {
    ...first.data,
    product: savedProduct,
    positionX: 0,
    tabletPositionY: 50,
    mobilePositionX: 31.63,
  };
  second.data = {
    anchorRole: 1,
    product: { ...savedProduct, handle: "another-speaker" },
  };
  first.loaderData = PRODUCT;
  second.loaderData = {
    ...PRODUCT,
    id: "second-product",
    title: "Another speaker",
  };
  heading.loaderData = PRODUCT;
  section.data = { ...section.data, layout: "product-slider" };
  section.children = [{ id: heading.id }, { id: second.id }, { id: first.id }];
  html = renderHotspotPage(data);
  assert.doesNotMatch(html, /Edited heading/);
  assert.match(html, /\/sections\/image-with-text\/speaker\.png/);
  assert.match(
    html,
    /--hotspot-x:63\.64%;--hotspot-y:68\.03%;--hotspot-tablet-x:61\.45%;--hotspot-tablet-y:65\.14%;--hotspot-mobile-x:73\.56%;--hotspot-mobile-y:81\.15%/,
  );
  assert.match(
    html,
    /--hotspot-x:0%;--hotspot-y:21\.82%;--hotspot-tablet-x:37\.4%;--hotspot-tablet-y:50%;--hotspot-mobile-x:31\.63%;--hotspot-mobile-y:28\.14%/,
  );
  assert.equal(html.match(/class="soundx-image-hotspot-page"/g)?.length, 2);
  assert.ok(
    html.indexOf(`data-wv-id="${second.id}"`) <
      html.indexOf(`data-wv-id="${first.id}"`),
  );

  let authoredScene = { url: "/authored-desktop.png", altText: "Custom room" };
  let authoredMobile = { url: "/authored-mobile.png" };
  for (let layout of ["product-slider", "image-only"]) {
    section.data = {
      ...section.data,
      layout,
      image: authoredScene,
      mobileImage: authoredMobile,
    };
    html = renderHotspotPage(data);
    assert.match(html, /authored-desktop\.png/);
    assert.match(html, /authored-mobile\.png/);
    assert.match(html, /alt="Custom room"/);
    assert.doesNotMatch(html, /\/sections\/image-with-text\/speaker\.png/);
  }
  assert.deepEqual(first.data?.product, savedProduct);
  assert.deepEqual(section.children, [
    { id: heading.id },
    { id: second.id },
    { id: first.id },
  ]);
  heading.data = { heading: "", headingLevel: "h5" };
  html = renderHotspotPage(data);
  assert.doesNotMatch(html, /image-hotspot-heading|Shop the looks/);
  section.data = {
    ...section.data,
    heading: "Stale flat heading",
    image: { url: "" },
    mobileImage: { url: "" },
  };
  section.children = [{ id: second.id }, { id: first.id }];
  html = renderHotspotPage(data);
  assert.match(html, /\/sections\/image-with-text\/speaker\.png/);
  assert.doesNotMatch(html, /image-hotspot-heading|Stale flat heading/);

  section.childIds = [first.id, second.id, heading.id];
  section.children = [];
  html = renderHotspotPage(data);
  assert.doesNotMatch(html, /soundx-image-hotspot-point|image-hotspot-heading/);
});

test("Legacy flat heading uses the same resolver and the legacy scene fallback", () => {
  let html = renderToStaticMarkup(
    createElement(ImageHotspot, {
      heading: "Legacy heading",
      headingLevel: "h3",
    }),
  );
  assert.match(html, /<h3[^>]*text-heading-h3[^>]*>Legacy heading<\/h3>/);
  assert.match(html, /\/sections\/image-with-text\/speaker\.png/);
});
