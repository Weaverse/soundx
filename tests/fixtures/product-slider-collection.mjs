import { mock } from "bun:test";
import assert from "node:assert/strict";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { createElement } from "react";
import { renderToReadableStream } from "react-dom/server";

mock.module("server-only", () => ({}));
mock.module("next/headers", () => ({
  headers: async () => new Headers({ host: "soundx.example" }),
}));
mock.module("next/server", () => ({ connection: async () => {} }));
mock.module("next/cache", () => ({ cacheLife() {} }));

process.env.PUBLIC_STORE_DOMAIN = "showcase-fixture.myshopify.com";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "fixture";

let saleOrder = [2, 1, ...Array.from({ length: 41 }, (_, index) => index + 3)];
let tagged = saleOrder.filter((id) => id === 2 || id === 19 || id >= 23);
let rankedOrder = [
  ...tagged,
  ...saleOrder.filter((id) => !tagged.includes(id)),
];
let firstCursor = "index+/=";
let collectionCalls = [];
let cardCalls = [];
let productCalls = [];
let authoredCollection = { handle: "sale" };
let sectionType = "collection-showcase";
let layout;
let failPage = false;
let repeatCursor = false;
let changedOrder = false;
let judgeMeCalls = [];
let shopifyZeros = new Set();
let judgeMeUnavailable = false;

function product(index, country) {
  let isVietnam = country === "VN";
  let currencyCode = isVietnam ? "VND" : "USD";
  let price = { amount: isVietnam ? "1500000" : "60", currencyCode };
  let photo = (finish, angle) => ({
    url: `https://cdn.shopify.com/sale-${index}-${finish}-angle-${angle}.webp`,
    altText: `${finish} ${angle}`,
  });
  let carbon = [2, 19, 99].includes(index) ? photo("carbon", "01") : null;
  let pearl = [2, 19].includes(index) ? photo("pearl", "01") : null;
  let featuredImage = index === 2 ? pearl : carbon;
  let alternate =
    index === 2
      ? photo("pearl", "02")
      : index === 99
        ? photo("carbon", "02")
        : null;
  let variant = {
    id: `gid://shopify/ProductVariant/${index}`,
    image: carbon,
    availableForSale: ![1, 19].includes(index),
    quantityAvailable: [1, 19].includes(index) ? 0 : 5,
    selectedOptions: [{ name: "Color", value: "Carbon" }],
    price,
    compareAtPrice: {
      amount: isVietnam
        ? index === 21
          ? "1200000"
          : "2200000"
        : index === 21
          ? "50"
          : "90",
      currencyCode: index === 20 ? "CAD" : currencyCode,
    },
  };
  return {
    __typename: "Product",
    id: `gid://shopify/Product/${index}`,
    handle: `sale-${index}`,
    title: `Sale fixture ${index}`,
    vendor: "SoundX Fixture",
    availableForSale: variant.availableForSale,
    totalInventory: variant.quantityAvailable,
    onlineStoreUrl:
      index === 19 ? "https://merchant.example/old?variant=19#specs" : null,
    tags: tagged.includes(index)
      ? [" Featured ", index === 19 ? " BestSeller " : " Best_Seller "]
      : ["archive"],
    featuredImage,
    images: {
      nodes: [featuredImage, carbon, pearl, alternate].filter(Boolean),
    },
    variants: {
      nodes:
        index === 22
          ? [
              {
                ...variant,
                price: { amount: isVietnam ? "1700000" : "70", currencyCode },
              },
            ]
          : [variant],
    },
    options: [
      {
        name: "Color",
        optionValues: [
          {
            name: "Carbon",
            swatch: { color: "#262627" },
            firstSelectableVariant: variant,
          },
          ...(pearl
            ? [
                {
                  name: "Pearl",
                  swatch: { color: "#faf9f6" },
                  firstSelectableVariant: {
                    ...variant,
                    id: `gid://shopify/ProductVariant/${index}00`,
                    image: pearl,
                    availableForSale: true,
                    quantityAvailable: 9,
                    selectedOptions: [{ name: "Color", value: "Pearl" }],
                  },
                },
              ]
            : []),
        ],
      },
    ],
    priceRange: { minVariantPrice: price },
    rating: [2, 19].includes(index)
      ? { value: '{"value":"4.25","scale_max":"5"}' }
      : null,
    ratingCount: shopifyZeros.has(index)
      ? { value: "0" }
      : index === 1
        ? { value: "" }
        : [2, 19].includes(index)
          ? { value: "7" }
          : null,
  };
}

function collectionPage(handle, after) {
  let nodes = [];
  let endCursor = null;
  if (handle === "sale") {
    let order = changedOrder ? saleOrder.toReversed() : saleOrder;
    if (!after) {
      nodes = order.slice(0, 17);
      endCursor = firstCursor;
    } else if (after === firstCursor) {
      // Repeat a GID across the minimal index pages, before either rank is sliced.
      nodes = order.slice(16);
      endCursor = repeatCursor ? firstCursor : null;
    } else {
      assert.fail(`Unexpected fixture cursor ${after}`);
    }
  } else if (handle === "alternate") {
    nodes = [42];
  } else if (handle === "missing") {
    return null;
  } else {
    assert.equal(handle, "empty");
  }
  return {
    handle,
    title: handle,
    description: "",
    image: null,
    products: {
      nodes: nodes.map((index) => {
        let { id, tags } = product(index);
        return { id, tags };
      }),
      pageInfo: { hasNextPage: Boolean(endCursor), endCursor },
    },
  };
}

mock.module("../../src/lib/storefront/shopify/client.ts", () => ({
  createShopifyReadClient: (_, locale) => ({
    graphql: async (query, { variables } = {}) => {
      if (query.includes("query StorefrontLocalization")) {
        let language = { isoCode: "EN" };
        let country = { isoCode: "US", currency: { isoCode: "USD" } };
        return {
          data: {
            localization: {
              country,
              language,
              availableCountries: [
                {
                  ...country,
                  defaultLanguage: language,
                  availableLanguages: [language],
                },
                {
                  isoCode: "VN",
                  currency: { isoCode: "VND" },
                  defaultLanguage: language,
                  availableLanguages: [language],
                },
              ],
            },
          },
        };
      }
      if (locale?.country === "VN") {
        assert.equal(locale.language, "EN");
        assert.match(
          query,
          /@inContext\(country: \$country, language: \$language\)/,
        );
      }
      if (query.includes("query ProductDetail(")) {
        productCalls.push(variables.handle);
        let pageInfo = { hasNextPage: false, endCursor: null };
        return {
          data: {
            product: {
              handle: variables.handle,
              title: variables.handle,
              collections: { nodes: [] },
              options: [],
              selectedOrFirstAvailableVariant: null,
              variants: { nodes: [], pageInfo },
              media: { nodes: [], pageInfo },
            },
          },
        };
      }
      if (query.includes("query ProductSliderProduct")) {
        assert.equal(variables.handle, "legacy");
        return {
          data: {
            product: { ...product(99), title: "Saved Pager product", tags: [] },
          },
        };
      }
      if (query.includes("query RecommendationCardNodes")) {
        cardCalls.push(variables.ids);
        if (failPage) return { errors: [{ message: "fixture failure" }] };
        // Return a different order to verify the GID hydration follows the rank.
        return {
          data: {
            nodes: variables.ids
              .toReversed()
              .map((id) =>
                product(Number(id.split("/").at(-1)), locale?.country),
              ),
          },
        };
      }
      assert.match(query, /query CollectionShowcaseIndex/);
      assert.doesNotMatch(query, /StorefrontCardProduct|filters:|sortKey:/);
      collectionCalls.push(variables);
      return {
        data: { collection: collectionPage(variables.handle, variables.after) },
      };
    },
  }),
}));

process.env.WEAVERSE_PROJECT_ID = "sale-fixture-project";
process.env.JUDGEME_PUBLIC_API_TOKEN = "fixture";
let assignments = [];
globalThis.fetch = async (url, init) => {
  let target = new URL(url);
  if (target.pathname === "/api/v1/widgets/preview_badge") {
    let id = Number(target.searchParams.get("external_id"));
    judgeMeCalls.push(id);
    if (judgeMeUnavailable) return new Response(null, { status: 503 });
    let rating = {
      1: [5, 4],
      3: [0, 0],
      17: [4.5, 6],
      99: [5, 3],
    }[id];
    if (!rating) return new Response(null, { status: 503 });
    let [average, count] = rating;
    return Response.json({
      badge: `<div data-average-rating="${average}" data-number-of-reviews="${count}"></div>`,
    });
  }
  assert.equal(target.pathname, "/api/public/project");
  let { params } = JSON.parse(init.body);
  assert.equal(params.type, "PRODUCT");
  assignments.push(params.handle);
  return Response.json({
    page: {
      id: "shared-product-template",
      rootId: "page-root",
      items: [
        { id: "page-root", type: "main", children: [{ id: "sale-root" }] },
        {
          id: "sale-root",
          type: sectionType,
          data: {
            layout,
            collection: authoredCollection,
            viewAllUrl: "/collections/sale",
            productHeadingLevel: "h4",
            reviewCountColor: "#123456",
            availabilityColor: "#654321",
          },
          children:
            sectionType === "product-slider"
              ? [{ id: "saved-product" }, { id: "sale-banner" }]
              : [{ id: "sale-banner" }],
        },
        {
          id: "sale-banner",
          type: `${sectionType}--banner`,
          data: { shopUrl: "/collections/sale" },
        },
        ...(sectionType === "product-slider"
          ? [
              {
                id: "saved-product",
                type: "product-slider--product",
                data: { product: { handle: "legacy" } },
              },
            ]
          : []),
      ],
    },
  });
};

let { default: ProductPage } = await import(
  "../../src/app/products/[handle]/page.tsx"
);
let { WeaversePage } = await import("../../src/lib/weaverse/page.tsx");
let { WeaverseRoot } = await import("../../src/lib/weaverse/root.tsx");
let { loadWeaversePage } = await import("../../src/lib/weaverse/server.ts");
let { GET } = await import(
  "../../src/app/api/collection-showcase/[handle]/route.ts"
);
let { POST } = await import("../../src/app/api/weaverse/revalidate/route.ts");
let { appendSliderProducts, sliderPageParams } = await import(
  "../../src/sections/product-slider/pagination.ts"
);

function renderPdp(handle) {
  return render(
    createElement(ProductPage, {
      params: Promise.resolve({ handle }),
      searchParams: Promise.resolve({}),
    }),
  );
}

async function render(content) {
  let stream = await renderToReadableStream(
    createElement(
      AppRouterContext.Provider,
      {
        value: { push() {}, replace() {}, prefetch() {}, bfcacheId: "test" },
      },
      content,
    ),
  );
  await stream.allReady;
  return new Response(stream).text();
}

function renderedIds(html) {
  return [
    ...html.matchAll(/data-product-id="gid:\/\/shopify\/Product\/(\d+)"/g),
  ].map((match) => Number(match[1]));
}

function badgedIds(html, label = "Best Seller") {
  return [
    ...html.matchAll(
      /<li data-product-id="gid:\/\/shopify\/Product\/(\d+)"[^>]*>(.*?)<\/li>/gs,
    ),
  ]
    .filter(([, , markup]) => markup.includes(`title="${label}"`))
    .map(([, id]) => Number(id));
}

function cardImages(html, id) {
  let start = html.indexOf(`<li data-product-id="gid://shopify/Product/${id}"`);
  assert.ok(start >= 0);
  let card = html.slice(start, html.indexOf("</li>", start));
  return (
    card.match(/<img\b[^>]*src="https:\/\/cdn\.shopify\.com\/sale-[^>]+>/g) ??
    []
  );
}

function readPayload(handle, searchParams) {
  return loadWeaversePage({
    type: "PRODUCT",
    handle,
    pathname: `/products/${handle}`,
    searchParams,
  });
}

function more(href, handle = "sale") {
  let { search } = new URL(href, "https://soundx.example");
  return GET(
    new Request(
      `https://soundx.example/api/collection-showcase/${handle}${search}`,
    ),
    {
      params: Promise.resolve({ handle }),
    },
  );
}

for (let pdp of ["sale-2", "sale-1"]) {
  let html = await renderPdp(pdp);
  assert.deepEqual(renderedIds(html), rankedOrder.slice(0, 16));
  assert.match(
    html,
    /data-wv-id="sale-root" data-wv-type="collection-showcase"/,
  );
  assert.match(
    html,
    /data-wv-id="sale-banner" data-wv-type="collection-showcase--banner"/,
  );
  assert.match(html, /href="\/products\/sale-2"/);
  assert.match(html, /Out of stock/);
  assert.deepEqual(badgedIds(html), rankedOrder.slice(0, 16));
  assert.match(html, /<h4[^>]*>Sale fixture 2<\/h4>/);
  assert.match(html, /aria-label="Carbon" aria-pressed="false"/);
  assert.match(html, /aria-label="Pearl" aria-pressed="false"/);
  let [featured, hover] = cardImages(html, 2);
  assert.match(featured, /sale-2-pearl-angle-01\.webp\?width=720/);
  assert.match(
    hover,
    /aria-hidden="true".*sale-2-pearl-angle-02\.webp\?width=720/,
  );
  let singleImage = cardImages(html, 19);
  assert.equal(singleImage.length, 1);
  assert.match(
    singleImage[0],
    /group-hover\/image:scale.*sale-19-carbon-angle-01/,
  );
  assert.match(html, /color:#123456/);
  assert.match(html, /color:#654321/);
  assert.doesNotMatch(
    html,
    /Saved Pager product|Portable Speaker|data-align-rows/,
  );
}
assert.deepEqual(assignments, ["sale-2", "sale-1"]);
assert.deepEqual(productCalls, ["sale-2", "sale-1"]);

let payload = await readPayload("sale-2");
let first = payload.page.items.find(({ id }) => id === "sale-root").loaderData;
let pages = {};

async function readAll(firstPage, order) {
  let expected = order === "ranked" ? rankedOrder : saleOrder;
  let merged = firstPage.products;
  let href = firstPage.nextHref;
  assert.deepEqual(
    merged.map(({ id }) => id),
    expected.slice(0, 16).map((id) => product(id).id),
  );
  while (href) {
    let cursor = sliderPageParams(href, "sale", undefined, order)?.get("after");
    assert.ok(cursor);
    let response = await more(href);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    let next = await response.json();
    assert.deepEqual(
      next.products.map(({ id }) => id),
      expected
        .slice(merged.length, merged.length + 16)
        .map((id) => product(id).id),
    );
    assert.notEqual(next.nextHref, href);
    pages[new URL(href, "https://soundx.example").search] = next;
    merged = appendSliderProducts(merged, next.products);
    href = next.nextHref;
  }
  return merged;
}
let ranked = await readAll(first.ranked, "ranked");
let raw = await readAll(first, "raw");
assert.deepEqual(
  ranked.map(({ id }) => id),
  rankedOrder.map((id) => product(id).id),
);
assert.deepEqual(
  raw.map(({ id }) => id),
  saleOrder.map((id) => product(id).id),
);
assert.deepEqual(
  appendSliderProducts(raw.slice(0, 16), [raw[15], ...raw.slice(16)]),
  raw,
);
let discounted = ranked.find(({ title }) => title === "Sale fixture 19");
assert.equal(discounted.href, "/products/sale-19?variant=19#specs");
assert.equal(discounted.bestSeller, true);
assert.equal(discounted.availableForSale, false);
assert.equal(discounted.quantityAvailable, 0);
assert.deepEqual(discounted.rating, { value: 4.25, count: 7 });
assert.deepEqual(first.products[1].rating, { value: 5, count: 4 });
assert.deepEqual(first.products[2].rating, { value: 0, count: 0 });
assert.deepEqual(raw[16].rating, { value: 4.5, count: 6 });
assert.equal(discounted.formattedPrice, "$60.00");
assert.equal(discounted.compareAtPrice, "$90.00");
assert.equal(discounted.colors[0].variant.compareAtPrice, "$90.00");
assert.equal(discounted.colors[0].variant.quantityAvailable, 0);
assert.equal(discounted.colors[1].variant.quantityAvailable, 9);
for (let index of [20, 21, 22]) {
  let regular = ranked.find(({ title }) => title === `Sale fixture ${index}`);
  assert.equal(regular.compareAtPrice, undefined);
  assert.equal(regular.bestSeller, false);
  assert.equal(regular.rating, undefined);
  if (index !== 22)
    assert.equal(regular.colors[0].variant.compareAtPrice, undefined);
}
assert.deepEqual(
  collectionCalls.slice(0, 2).map(({ after }) => after),
  [undefined, firstCursor],
);
for (let call of collectionCalls) {
  assert.equal(call.handle, "sale");
  assert.equal(call.first, 250);
}
let firstUnion = [
  ...new Set([...saleOrder.slice(0, 16), ...rankedOrder.slice(0, 16)]),
];
assert.deepEqual(
  cardCalls.slice(0, 2).flat(),
  firstUnion.map((id) => product(id).id),
);
assert.ok(cardCalls.every((ids) => ids.length <= 16));
assert.ok(judgeMeCalls.includes(17));
assert.ok(!judgeMeCalls.includes(2) && !judgeMeCalls.includes(19));

async function renderPages(showBadges, label, merged = false) {
  let data = structuredClone(payload);
  let root = data.page.items.find(({ id }) => id === "sale-root");
  root.data = { ...root.data, showBadges };
  if (merged) {
    root.loaderData = { ...first, products: raw, ranked: { products: ranked } };
  }
  return render(
    createElement(
      WeaverseRoot,
      { merchantOverrides: { productSlider: { bestSeller: label } } },
      createElement(WeaversePage, { data, projectId: "sale-fixture-project" }),
    ),
  );
}

let withBadges = await renderPages(true, "Top pick", true);
assert.deepEqual(renderedIds(withBadges), rankedOrder);
assert.deepEqual(badgedIds(withBadges, "Top pick"), tagged);
assert.doesNotMatch(withBadges, /Best Seller/);
for (let [enabled, label] of [
  [false, "Best Seller"],
  [true, ""],
  [true, "   "],
]) {
  let html = await renderPages(enabled, label);
  assert.deepEqual(renderedIds(html), saleOrder.slice(0, 16));
  assert.deepEqual(badgedIds(html), []);
}

repeatCursor = true;
assert.equal((await more(first.ranked.nextHref)).status, 502);
repeatCursor = false;
failPage = true;
assert.equal((await more(first.ranked.nextHref)).status, 502);
failPage = false;
assert.equal((await more(first.ranked.nextHref)).status, 200);
changedOrder = true;
assert.equal((await more(first.ranked.nextHref)).status, 409);
changedOrder = false;
assert.equal((await more(first.ranked.nextHref, "alternate")).status, 409);
assert.equal(
  (await more(first.ranked.nextHref.replace("ranked.", "raw."))).status,
  409,
);
assert.equal((await more("/collections/sale?after=one&after=two")).status, 400);
let rankedCursor = sliderPageParams(first.ranked.nextHref, "sale")?.get(
  "after",
);
assert.equal(
  sliderPageParams(first.ranked.nextHref, "sale", new Set([rankedCursor])),
  undefined,
);
assert.equal(
  sliderPageParams(first.ranked.nextHref, "sale", undefined, "raw"),
  undefined,
);
assert.equal(sliderPageParams("/collections/sale?after=", "sale"), undefined);
assert.equal(
  sliderPageParams("/collections/alternate?after=one", "sale"),
  undefined,
);

let vietnam = await readPayload("sale-2", { country: "VN", language: "VI" });
let vietnamPage = vietnam.page.items.find(({ id }) => id === "sale-root")
  .loaderData.ranked;
assert.match(vietnamPage.products[0].formattedPrice, /1,500,000/);
assert.match(vietnamPage.products[0].formattedPrice, /₫/);
assert.match(vietnamPage.products[0].href, /country=VN&language=EN/);
let vietnamQuery = sliderPageParams(vietnamPage.nextHref, "sale");
assert.equal(vietnamQuery.get("country"), "VN");
assert.equal(vietnamQuery.get("language"), "EN");
let vietnamNext = await more(vietnamPage.nextHref);
assert.equal(vietnamNext.status, 200);
assert.ok(
  (await vietnamNext.json()).products.every(({ formattedPrice }) =>
    formattedPrice.includes("₫"),
  ),
);
let foreignCursor = new URL(vietnamPage.nextHref, "https://soundx.example");
foreignCursor.searchParams.set("country", "US");
assert.equal((await more(foreignCursor.href)).status, 409);
assert.equal((await more(`${vietnamPage.nextHref}&language=EN`)).status, 400);

authoredCollection = { handle: "alternate" };
assert.deepEqual(renderedIds(await renderPdp("sale-2")), [42]);
let alternatePayload = await readPayload("sale-2");
async function revalidate(data) {
  let response = await POST(
    new Request("https://soundx.example/api/weaverse/revalidate", {
      method: "POST",
      body: JSON.stringify({
        draftItem: { id: "sale-root", type: sectionType, data },
        routeContext: {
          pathname: "/products/sale-2",
          search: "?isDesignMode=true",
          pageType: "PRODUCT",
          handle: "sale-2",
        },
      }),
    }),
  );
  assert.equal(response.status, 200);
  return (await response.json()).loaderData;
}
let revalidated = await revalidate({ collection: authoredCollection });
assert.deepEqual(
  revalidated.products.map(({ id }) => id),
  [product(42).id],
);
assert.equal(revalidated.nextHref, undefined);
assert.equal(await revalidate({ collection: null }), null);
for (let handle of ["empty", "missing"]) {
  authoredCollection = { handle };
  let html = await renderPdp("sale-2");
  assert.match(html, /Time limited sale/);
  assert.match(html, /data-wv-id="sale-banner"/);
  assert.doesNotMatch(
    html,
    /carousel-track|Saved Pager product|Portable Speaker/,
  );
}
authoredCollection = { handle: "sale" };
sectionType = "product-slider";
layout = "carousel";
let legacyCarousel = await renderPdp("sale-2");
assert.match(
  legacyCarousel,
  /data-wv-id="sale-root" data-wv-type="product-slider"/,
);
assert.match(
  legacyCarousel,
  /data-wv-id="sale-banner" data-wv-type="product-slider--banner"/,
);
assert.match(legacyCarousel, /banner-diamond\.webp/);
assert.doesNotMatch(legacyCarousel, /Saved Pager product/);
assert.deepEqual(renderedIds(legacyCarousel), rankedOrder.slice(0, 16));
assert.deepEqual(badgedIds(legacyCarousel), rankedOrder.slice(0, 16));
assert.equal(cardImages(legacyCarousel, 2).length, 1);
assert.doesNotMatch(
  cardImages(legacyCarousel, 19)[0],
  /group-hover\/image:scale/,
);
assert.equal(
  await revalidate({ layout: "pager", collection: authoredCollection }),
  null,
);
layout = "pager";
let readsBeforePager = collectionCalls.length;
let pager = await renderPdp("sale-2");
assert.match(pager, /data-layout="pager"/);
assert.match(pager, /data-wv-id="saved-product"/);
assert.match(pager, /Saved Pager product/);
assert.match(pager, /aria-label="5\/5"/);
assert.match(pager, />\((?:<!-- -->)?3(?:<!-- -->)?\)<\/span>/);
assert.match(pager, /sale-99-carbon-angle-01/);
assert.doesNotMatch(pager, /sale-99-carbon-angle-02|group-hover\/image:scale/);
assert.doesNotMatch(pager, /carousel-track/);
assert.equal(collectionCalls.length, readsBeforePager);
assert.ok(judgeMeCalls.includes(99));

function assertUnratedCard(html) {
  assert.match(html, /aria-label="0\/5"/);
  assert.match(html, />\((?:<!-- -->)?0(?:<!-- -->)?\)<\/span>/);
  assert.equal(
    (html.match(/src="\/icons\/product-rating-star\.svg"/g) ?? []).length,
    5,
  );
}

// These three products would otherwise show positive Judge.me aggregates.
shopifyZeros = new Set([1, 17, 99]);
for (let unavailable of [false, true]) {
  judgeMeUnavailable = unavailable;
  let previousCalls = judgeMeCalls.length;
  layout = "pager";
  assertUnratedCard(await renderPdp("sale-2"));

  layout = "carousel";
  let data = await readPayload("sale-2");
  let root = data.page.items.find(({ id }) => id === "sale-root");
  let initial = root.loaderData;
  let response = await more(initial.nextHref);
  assert.equal(response.status, 200);
  let next = await response.json();
  for (let [products, id] of [
    [initial.products, 1],
    [next.products, 17],
  ]) {
    let card = products.find((entry) => entry.id === product(id).id);
    assert.deepEqual(card.rating, { value: 0, count: 0 });
    root.data.showBadges = false;
    root.loaderData = { ...initial, products: [card], nextHref: undefined };
    assertUnratedCard(
      await render(
        createElement(WeaversePage, {
          data,
          projectId: "sale-fixture-project",
        }),
      ),
    );
  }
  let calls = judgeMeCalls.slice(previousCalls);
  assert.ok(calls.length > 0);
  assert.ok(calls.every((id) => !shopifyZeros.has(id)));
}

if (process.argv.includes("--emit-browser-fixture")) {
  process.stdout.write(
    JSON.stringify({
      payload,
      alternatePayload,
      pages,
      saleOrder,
      rankedOrder,
      catalog: Object.fromEntries(
        saleOrder.map((id) => {
          let entry = product(id);
          return [entry.id, entry];
        }),
      ),
      indexPages: {
        undefined: collectionPage("sale").products,
        [firstCursor]: collectionPage("sale", firstCursor).products,
      },
    }),
  );
}
