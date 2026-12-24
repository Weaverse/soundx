import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { MarketProvider } from "../src/components/market/market-provider";
import {
  type ProductDetail,
  type ProductImage,
  productGalleryImages,
  productOptionHref,
  resolveProductDetail,
  selectionVariant,
} from "../src/lib/storefront/shopify/product-detail";
import { WEAVERSE_COMPONENTS } from "../src/lib/weaverse/components";
import { WeaversePage } from "../src/lib/weaverse/page";
import { WeaverseRoot } from "../src/lib/weaverse/root";
import { SECTION_SCHEMAS } from "../src/lib/weaverse/section-schemas";
import { hasVisibleSection } from "../src/lib/weaverse/section-visibility";
import type { ProductDataContext } from "../src/sections/main-product/context";
import {
  MAIN_PRODUCT_SCHEMA,
  MAIN_PRODUCT_SCHEMAS,
  SHOP_PAY_SCHEMA,
  SIMILAR_PRODUCTS_SCHEMA,
  SPECIFICATIONS_SCHEMA,
} from "../src/sections/main-product/schema";

function image(name: string): ProductImage {
  return {
    url: `https://cdn.shopify.com/${name}.jpg`,
    altText: name,
    width: 1000,
    height: 1000,
  };
}

function variant(
  id: string,
  finish: string,
  warranty: string,
  image: ProductImage,
  availableForSale = true,
): NonNullable<ProductDetail["selected"]> {
  return {
    id: `gid://shopify/ProductVariant/${id}`,
    availableForSale,
    currentlyNotInStock: false,
    requiresComponents: false,
    quantityAvailable: availableForSale ? 12 : 0,
    price: { amount: "129.95", currencyCode: "USD" },
    compareAtPrice: null,
    image,
    selectedOptions: [
      { name: "Finish", value: finish },
      { name: "Warranty", value: warranty },
    ],
  };
}

let onyx = image("quietform-onyx-angle-01");
let pearl = image("quietform-pearl-angle-01");
let finishOption = {
  name: "Finish",
  optionValues: [{ name: "Onyx" }, { name: "Pearl" }],
};

test("each Finish has an exclusive gallery independent of the selected Warranty", () => {
  let original = variant("1", "Onyx", "6 months", onyx);
  let source = variant("2", "Pearl", "6 months", pearl);
  let target = variant(
    "3",
    "Pearl",
    "2 years",
    { ...onyx, url: `${onyx.url}?width=400` },
    false,
  );
  let variants = [original, source, target];
  let pearlAngle = image("quietform-pearl-angle-02");
  let onyxAngle = image("quietform-onyx-angle-02");
  let media = [onyx, image("lifestyle"), pearlAngle, pearl, onyxAngle];

  let selected = selectionVariant(variants, original, target.selectedOptions);
  assert.equal(selected, target);
  assert.deepEqual(
    productGalleryImages(media, variants, original, onyx, finishOption),
    [onyx, onyxAngle],
  );
  for (let choice of [source, selected]) {
    assert.deepEqual(
      productGalleryImages(media, variants, choice, onyx, finishOption),
      [pearl, pearlAngle],
    );
  }
});

test("a sole featured fallback follows its catalog filename across Warranty selections", () => {
  let onyxAngle = image("quietform-onyx-angle-02");
  let pearlAngle = image("quietform-pearl-angle-02");
  let onyxVariant = variant("1", "Onyx", "6 months", onyxAngle);
  let pearlSixMonths = variant("2", "Pearl", "6 months", pearl);
  let pearlTwoYears = variant("3", "Pearl", "2 years", {
    ...onyx,
    url: `${onyx.url}?width=400`,
  });
  let variants = [onyxVariant, pearlSixMonths, pearlTwoYears];
  let media = [onyx, pearlAngle, pearl, onyxAngle];

  for (let selected of [pearlSixMonths, pearlTwoYears]) {
    assert.deepEqual(
      productGalleryImages(media, variants, selected, onyx, finishOption),
      [pearl, pearlAngle],
    );
  }
  assert.deepEqual(
    productGalleryImages(media, variants, onyxVariant, onyx, finishOption),
    [onyxAngle, onyx],
  );
});

test("only confirmed photos render when naming is incomplete; products without Finish keep shared media", () => {
  let linked = image("merchant-photo");
  let generic = image("shared-photo");
  let original = variant("1", "Onyx", "6 months", generic);
  let pearlOnly = variant("2", "Pearl", "6 months", linked);
  let sharedPearl = variant("3", "Pearl", "2 years", generic);
  let variants = [original, pearlOnly, sharedPearl];
  assert.deepEqual(
    productGalleryImages(
      [generic],
      variants,
      sharedPearl,
      generic,
      finishOption,
    ),
    [linked],
  );
  for (let choices of [variants, [original, pearlOnly]]) {
    assert.deepEqual(
      productGalleryImages([generic], choices, original, generic, finishOption),
      [],
    );
  }

  let media = [linked, generic, { ...linked, url: `${linked.url}?width=400` }];
  assert.deepEqual(productGalleryImages(media, variants, original, generic), [
    linked,
    generic,
  ]);
  assert.deepEqual(productGalleryImages([], [], null, null), []);
});

test("unavailable exact choices stay distinct from sold out and selection URLs keep tracking and Studio params", () => {
  let preferred = variant("1", "Onyx", "6 months", onyx);
  let soldOut = variant("2", "Pearl", "2 years", pearl, false);
  assert.equal(
    selectionVariant([preferred, soldOut], preferred, soldOut.selectedOptions),
    soldOut,
  );
  assert.equal(
    selectionVariant([preferred, soldOut], preferred, [
      { name: "Finish", value: "Pearl" },
      { name: "Warranty", value: "6 months" },
    ]),
    null,
  );

  let href = productOptionHref(
    "/products/quietform",
    ["Finish", "Warranty"],
    soldOut.selectedOptions,
    new URLSearchParams(
      "Finish=Onyx&Warranty=6+months&variant=123&isPreviewMode=true&sectionType=main-product&utm_source=a&utm_source=b",
    ),
  );
  let url = new URL(href, "https://example.com");
  assert.equal(url.pathname, "/products/quietform");
  assert.deepEqual(url.searchParams.getAll("utm_source"), ["a", "b"]);
  assert.equal(url.searchParams.get("Finish"), "Pearl");
  assert.equal(url.searchParams.get("Warranty"), "2 years");
  assert.equal(url.searchParams.get("sectionType"), "main-product");
  assert.equal(url.searchParams.get("isPreviewMode"), "true");
  assert.equal(url.searchParams.has("variant"), false);
});

test("picker links reach disconnected variants and keep exact sold-out selections", () => {
  let black = variant("1", "Black", "1 year", onyx);
  let white = variant("2", "White", "2 years", pearl);
  let blackSoldOut = variant("3", "Black", "2 years", onyx, false);
  let whiteSoldOut = variant("4", "White", "3 years", pearl, false);
  let product = {
    id: "gid://shopify/Product/10",
    handle: "quietform",
    title: "Quietform",
    vendor: "SoundX",
    description: "Description",
    summary: "Summary",
    seo: { title: null, description: null },
    requiresSellingPlan: false,
    selectedOrFirstAvailableVariant: black,
    featuredImage: null,
    collections: { nodes: [] },
    variants: { nodes: [], pageInfo: { endCursor: null, hasNextPage: false } },
    media: { nodes: [], pageInfo: { endCursor: null, hasNextPage: false } },
    options: [
      { name: "Finish", values: ["Black", "White", "Red"] },
      { name: "Warranty", values: ["1 year", "2 years", "3 years"] },
    ].map(({ name, values }) => ({
      name,
      optionValues: values.map((value) => ({ name: value, swatch: null })),
    })),
  };
  let pathname = "/products/quietform";
  let search = new URLSearchParams(
    "Finish=Black&Warranty=1+year&utm_source=a&utm_source=b&isPreviewMode=true&sectionType=main-product",
  );

  function resolve(variants: (typeof black)[], params = search) {
    return resolveProductDetail(product, variants, [], params, pathname);
  }

  function choice(detail: ProductDetail, name: string, value: string) {
    let option = detail.options
      .find((option) => option.name === name)
      ?.values.find((option) => option.value === value);
    assert.ok(option);
    return option;
  }

  let variants = [black, white];
  let detail = resolve(variants);
  for (let option of [
    choice(detail, "Finish", "White"),
    choice(detail, "Warranty", "2 years"),
  ]) {
    assert.ok(option.href);
    assert.equal(option.available, true);
    let url = new URL(option.href, "https://example.com");
    assert.equal(url.pathname, pathname);
    assert.equal(url.searchParams.get("Finish"), "White");
    assert.equal(url.searchParams.get("Warranty"), "2 years");
    assert.deepEqual(url.searchParams.getAll("utm_source"), ["a", "b"]);
    assert.equal(url.searchParams.get("isPreviewMode"), "true");
    assert.equal(url.searchParams.get("sectionType"), "main-product");
    assert.equal(resolve(variants, url.searchParams).selected, white);
  }
  assert.equal(choice(detail, "Finish", "Red").href, null);
  assert.equal(
    resolve(variants, new URLSearchParams("Finish=White&Warranty=1+year"))
      .selected,
    null,
  );

  variants = [black, whiteSoldOut, white, blackSoldOut];
  detail = resolve(variants);
  assert.equal(choice(detail, "Finish", "White").available, true);
  for (let [value, target] of [
    ["2 years", blackSoldOut],
    ["3 years", whiteSoldOut],
  ] as const) {
    let option = choice(detail, "Warranty", value);
    assert.equal(option.available, false);
    assert.ok(option.href);
    let { searchParams } = new URL(option.href, "https://example.com");
    assert.equal(resolve(variants, searchParams).selected, target);
  }
});

test("real Weaverse renderer preserves slots, authored ordering and explicit empty children", async () => {
  assert.equal(MAIN_PRODUCT_SCHEMA.limit, 1);
  assert.equal(typeof MAIN_PRODUCT_SCHEMA.enabled, "function");
  for (let schema of MAIN_PRODUCT_SCHEMAS) {
    assert.equal(
      SECTION_SCHEMAS.find((entry) => entry.type === schema.type),
      schema,
    );
    assert.equal(
      WEAVERSE_COMPONENTS.find((entry) => entry.schema.type === schema.type)
        ?.schema,
      schema,
    );
  }

  let data = await createWeaverseNextServerClient({
    components: SECTION_SCHEMAS.map((schema) => ({
      schema,
      default: () => null,
    })),
    projectId: "main-product-test",
    requestContext: {
      pageType: "PRODUCT",
      searchParams: new URLSearchParams(
        "isPreviewMode=true&sectionType=main-product",
      ),
    },
  }).loadPage({ type: "PRODUCT", handle: "quietform" });
  assert.ok(data);
  let root = data.page.items.find(({ type }) => type === "main");
  let section = data.page.items.find(({ type }) => type === "main-product");
  let details = data.page.items.find(({ type }) => type === "mp--details");
  let info = data.page.items.find(({ type }) => type === "mp--info");
  let purchase = data.page.items.find(({ type }) => type === "mp--purchase");
  let specs = data.page.items.find(
    ({ type }) => type === SPECIFICATIONS_SCHEMA.type,
  );
  let similar = data.page.items.find(
    ({ type }) => type === SIMILAR_PRODUCTS_SCHEMA.type,
  );
  let shopPay = data.page.items.find(
    ({ type }) => type === SHOP_PAY_SCHEMA.type,
  );
  assert.ok(root?.children);
  assert.ok(section?.children && details?.children && info?.children);
  assert.ok(purchase?.children && specs && similar && shopPay);
  assert.equal(section.children.length, 3);
  assert.equal(details.children.length, 2);
  assert.equal(info.children.length, 6);
  assert.equal(info.children.at(-2)?.id, specs.id);
  assert.equal(purchase.children.at(2)?.id, shopPay.id);
  assert.equal(purchase.children.at(-1)?.id, similar.id);
  assert.equal(
    data.page.items.find(({ id }) => id === purchase.children?.at(-2)?.id)
      ?.type,
    "mp--shipping-note",
  );
  let product: ProductDetail = {
    title: "Quietform",
    vendor: "SoundX",
    description: "Full description",
    summary: "Summary",
    requiresSellingPlan: false,
    collection: null,
    selected: variant("1", "Onyx", "6 months", onyx),
    images: [],
    options: [],
  };
  let longTitle =
    "SoundX wireless studio headphones with active noise cancellation and multi-device pairing";
  let source = {
    product,
    specifications: [
      {
        id: "audio",
        title: "Sound & Acoustics",
        items: [
          {
            id: "driver",
            key: "driver",
            label: "Driver Size",
            value: "42 mm dynamic",
          },
        ],
      },
    ],
    similarProducts: Array.from({ length: 13 }, (_, index) => ({
      id: `gid://shopify/Product/${index}`,
      href: `/products/similar-${index}`,
      title: index === 12 ? longTitle : `Similar card ${index}`,
      vendor: "SoundX",
      bestSeller: index === 12,
      featuredImage: null,
      images: [],
      formattedPrice: "$29.00",
      compareAtPrice: index === 12 ? "$10,499,929.00" : undefined,
      availableForSale: index !== 1,
      quantityAvailable: index === 1 ? 0 : 2,
      rating: index === 12 ? { value: 4.5, count: 1234567890 } : undefined,
      sizes: undefined,
      colors:
        index === 12
          ? Array.from({ length: 8 }, (_, color) => ({
              label: `Finish ${color + 1}`,
              color: "#123456",
              swatchImage: undefined,
              variant: {
                id: `gid://shopify/ProductVariant/${color + 1}`,
                image: { url: "/variant.png", altText: null },
                gallery: [],
                selectedOptions: [],
                availableForSale: color !== 1,
                quantityAvailable: color === 1 ? 0 : 2,
                price: "$29.00",
                compareAtPrice: "$10,499,929.00",
              },
            }))
          : undefined,
    })),
  };
  let original = info.children;

  function render(
    fixture?: ProductDataContext,
    designMode = false,
    sectionPreview = false,
    badgeTranslation?: string,
  ) {
    assert.ok(data);
    // Reopen as serialized authored data to exercise legacy references.
    let saved = JSON.parse(JSON.stringify(data)) as typeof data;
    saved.page.id = "saved-product";
    saved.configs = {
      ...saved.configs,
      isDesignMode: designMode,
      isPreviewMode: sectionPreview,
    };
    let page = createElement(MarketProvider, {
      initial: {
        applied: { country: "US", language: "EN", currency: "USD" },
        countries: [],
      },
      initialQuery: "",
      // biome-ignore lint/correctness/noChildrenProp: MarketProvider requires children in its typed props.
      children: createElement(WeaversePage, {
        data: saved,
        projectId: "main-product-test",
        dataContext: fixture ?? { product },
      }),
    });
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
        badgeTranslation === undefined
          ? page
          : createElement(WeaverseRoot, {
              // biome-ignore lint/correctness/noChildrenProp: WeaverseRoot requires children in its typed props.
              children: page,
              merchantOverrides: {
                productSlider: { bestSeller: badgeTranslation },
              },
            }),
      ),
    );
  }

  let pearlLead = { ...pearl, url: `${pearl.url}?v=1&width=100` };
  let gallery = render({
    product: {
      ...product,
      selected: variant("2", "Pearl", "6 months", pearlLead),
      images: [pearlLead, image("quietform-pearl-angle-02")],
    },
  });
  let slides = gallery.match(/<img\b[^>]*width=1320[^>]*>/g) ?? [];
  assert.equal(slides.length, 2);
  assert.match(slides[0], /loading="eager"/);
  assert.match(slides[0], /fetchpriority="high"/i);
  assert.match(slides[0], /quietform-pearl-angle-01\.jpg\?v=1&amp;width=1320/);
  assert.match(slides[1], /loading="lazy"/);
  assert.doesNotMatch(slides[1], /fetchpriority=/i);
  assert.doesNotMatch(gallery, /quietform-onyx-angle-01/);

  let preset = render(source);
  assert.doesNotMatch(preset, /Buy with Shop Pay/);
  let selected = product.selected;
  assert.ok(selected);
  shopPay.data = { showShopPay: true };
  assert.match(
    render({ product }),
    /href="\/cart\/1:1\?payment=shop_pay[^"]*"[^>]*aria-label="Buy with Shop Pay"/,
  );
  let purchaseOrder = purchase.children;
  let shopPayLink = purchaseOrder.find(({ id }) => id === shopPay.id);
  assert.ok(shopPayLink);
  assert.match(render({ product }), /mp--add-to-bag.*mp--shop-pay/);
  purchase.children = [
    shopPayLink,
    ...purchaseOrder.filter(({ id }) => id !== shopPay.id),
  ];
  assert.match(render({ product }), /mp--shop-pay.*mp--add-to-bag/);
  purchase.children = purchaseOrder.filter(({ id }) => id !== shopPay.id);
  assert.doesNotMatch(render({ product }), /Buy with Shop Pay/);
  purchase.children = purchaseOrder;
  let soldOut = render({
    product: { ...product, selected: { ...selected, availableForSale: false } },
  });
  assert.match(
    soldOut,
    /<button\b[^>]*aria-label="Buy with Shop Pay"[^>]* disabled=""/,
  );
  assert.doesNotMatch(soldOut, /payment=shop_pay/);
  let invalidVariant = render({
    product: {
      ...product,
      selected: { ...selected, id: "gid://shopify/Product/1" },
    },
  });
  assert.doesNotMatch(invalidVariant, /payment=shop_pay/);
  shopPay.data = { showShopPay: false };
  assert.match(
    preset,
    /mp--specifications.*<details\b[^>]*\bopen="">.*Specifications.*<caption>Sound &amp; Acoustics<\/caption>.*42 mm dynamic.*mp--description/,
  );
  assert.doesNotMatch(preset, /soundx-mp-specification-intro/);
  assert.match(
    preset,
    /mp--shipping-note.*mp--similar-products.*<h2[^>]*>Similar Products<\/h2>/,
  );
  assert.equal((preset.match(/<article /g) ?? []).length, 12);
  let cards = preset.match(/<article .*?<\/article>/g) ?? [];
  let [firstCard] = cards;
  assert.ok(firstCard);
  assert.match(firstCard, /Best Seller/);
  assert.match(firstCard, /data-align-rows="true"/);
  assert.match(firstCard, new RegExp(`aria-label="${longTitle}"`));
  assert.match(
    firstCard,
    new RegExp(`data-card-slot="title"[^>]*>${longTitle}</h3>`),
  );
  assert.match(firstCard, /data-card-slot="rating"/);
  assert.match(firstCard, /data-card-slot="swatches"/);
  assert.match(firstCard, /aria-label="Finish 2" aria-pressed="false"/);
  assert.doesNotMatch(
    cards[1],
    /data-card-slot="rating"|data-card-slot="swatches"|<del/,
  );
  assert.doesNotMatch(preset, /href="\/products\/similar-11"/);
  let blank = render(source, false, false, "");
  assert.doesNotMatch(blank, /Best Seller|href="\/products\/similar-12"/);
  assert.match(blank, /href="\/products\/similar-11"/);
  assert.ok(cards.slice(1).every((card) => !card.includes("Best Seller")));
  assert.match(preset, /href="\/products\/similar-0"/);
  assert.doesNotMatch(preset, /View All/);

  specs.data = { label: "Technical data", openByDefault: false };
  similar.data = {
    heading: "Explore more",
    headingLevel: "h4",
    maximumProducts: 10,
    showBadges: false,
  };
  let persisted = render(source);
  assert.match(
    persisted,
    /mp--specifications.*<details\b(?![^>]*\bopen=)[^>]*><summary>Technical data/,
  );
  assert.match(persisted, /<h4[^>]*>Explore more<\/h4>/);
  assert.equal((persisted.match(/<article /g) ?? []).length, 10);
  assert.doesNotMatch(persisted, /Best Seller|href="\/products\/similar-12"/);
  assert.deepEqual(
    [
      ...persisted.matchAll(
        /data-product-id="gid:\/\/shopify\/Product\/(\d+)"/g,
      ),
    ].map((match) => Number(match[1])),
    Array.from({ length: 10 }, (_, index) => index),
  );

  let withIntro = {
    ...source,
    specificationsIntro: "Tuned for <quiet> listening.\nTravels well.",
  };
  assert.match(
    render(withIntro),
    /<\/summary><p class="soundx-mp-specification-intro">Tuned for &lt;quiet&gt; listening\.\nTravels well\.<\/p><div class="soundx-mp-specification-groups">/,
  );
  specs.data = { ...specs.data, introTextColor: "#123456" };
  assert.match(
    render(withIntro),
    /<p class="soundx-mp-specification-intro" style="color:#123456">[^<]+<\/p><div class="soundx-mp-specification-groups">/,
  );
  specs.data = { ...specs.data, introTextColor: "" };
  assert.match(render(withIntro), /<p class="soundx-mp-specification-intro">/);
  let introOnly = render({
    product,
    specificationsIntro: withIntro.specificationsIntro,
  });
  assert.match(introOnly, /soundx-mp-specification-intro/);
  assert.doesNotMatch(
    introOnly,
    /soundx-mp-specification-groups|soundx-mp-editor-empty/,
  );

  let small = render({
    ...source,
    similarProducts: source.similarProducts.slice(0, 7),
  });
  assert.equal((small.match(/<article /g) ?? []).length, 7);

  assert.doesNotMatch(render(), /mp--specifications|mp--similar-products/);
  for (let preview of [
    render(undefined, true),
    render(undefined, false, true),
  ]) {
    assert.match(preview, new RegExp(`data-wv-id="${specs.id}"`));
    assert.match(preview, new RegExp(`data-wv-id="${similar.id}"`));
    assert.match(preview, /soundx-mp-editor-empty/);
    assert.doesNotMatch(preview, /<article /);
  }

  section.children.reverse();
  details.children.reverse();
  info.children = [...original].reverse();
  purchase.children.reverse();
  assert.match(
    render(source),
    /mp--description.*mp--specifications.*mp--similar-products.*mp--shipping-note/,
  );
  purchase.children = purchase.children.filter(({ id }) => id !== similar.id);
  assert.doesNotMatch(render(source), /mp--similar-products/);
  assert.equal(
    hasVisibleSection(data.page, SIMILAR_PRODUCTS_SCHEMA.type, {
      respectEmptyChildren: true,
    }),
    false,
  );

  let html = render();
  assert.match(html, /<h1[^>]*>Quietform<\/h1>/);
  assert.match(
    html,
    /name="merchandiseId" value="gid:\/\/shopify\/ProductVariant\/1"/,
  );
  assert.match(
    html,
    /mp--breadcrumb.*mp--gallery.*mp--details.*mp--info.*mp--description.*mp--title.*mp--purchase/,
  );
  assert.match(html, new RegExp(`data-wv-id="${info.id}"`));

  info.children = [];
  info.childIds = original.map(({ id }) => id);
  assert.doesNotMatch(
    render(source),
    /data-wv-type="mp--(?:title|specifications)"/,
  );
  assert.equal(
    hasVisibleSection(data.page, SPECIFICATIONS_SCHEMA.type, {
      respectEmptyChildren: true,
    }),
    false,
  );
  delete info.children;
  assert.match(render(), /data-wv-type="mp--title"/);
  assert.equal(
    hasVisibleSection(data.page, SPECIFICATIONS_SCHEMA.type, {
      respectEmptyChildren: true,
    }),
    true,
  );

  root.childIds = root.children.map(({ id }) => id);
  root.children = [];
  assert.doesNotMatch(render(), /data-wv-type="main-product"/);
  delete root.children;
  assert.match(render(), /data-wv-type="main-product"/);
});

test("similar products filter Shopify pages before applying the product limit", () => {
  execFileSync(
    process.execPath,
    [new URL("./fixtures/similar-products.mjs", import.meta.url).pathname],
    { stdio: "pipe" },
  );
});

test("PDP accepts missing optional inventory counts across Shopify variant pages", () => {
  execFileSync(
    process.execPath,
    [
      new URL("./fixtures/product-detail-inventory.mjs", import.meta.url)
        .pathname,
    ],
    { stdio: "pipe" },
  );
});

test("Hydrogen cart confirms quantities and discounts and isolates the cookie session", () => {
  execFileSync(
    process.execPath,
    [new URL("./fixtures/main-product-cart.mjs", import.meta.url).pathname],
    {
      stdio: "pipe",
    },
  );
});

test("Shop Pay preserves each fresh session's applied country through the Shopify redirect", () => {
  execFileSync(
    process.execPath,
    [new URL("./fixtures/shop-pay-market.mjs", import.meta.url).pathname],
    { stdio: "pipe" },
  );
});
