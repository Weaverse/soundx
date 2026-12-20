import { mock } from "bun:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { NextRequest } from "next/server";
import { createElement } from "react";
import { renderToReadableStream } from "react-dom/server";

mock.module("server-only", () => ({}));
let next = await import("next/server");
mock.module("next/server", () => ({ ...next, connection: async () => {} }));
let navigation = await import("next/navigation");
mock.module("next/navigation", () => ({
  ...navigation,
  useRouter: () => ({ push() {} }),
}));
mock.module("next/headers", () => ({
  headers: async () => new Headers({ host: "soundx.example" }),
}));

let cart = null;
let { CartProvider } = await import(
  "../../src/lib/storefront/shopify/cart-client"
);

let { default: CartPage } = await import("../../src/app/cart/page");
let { PreviewCartItems } = await import("../../src/app/cart/cart-lines");
let { SAMPLE_CART } = await import("../../src/app/cart/cart-sample");
let { WeaverseRoot } = await import("../../src/lib/weaverse/root");
let { loadWeaversePage } = await import("../../src/lib/weaverse/server");
let { clientRequestContext } = await import(
  "../../src/lib/weaverse/request-context"
);
let { collectionShowcaseSchema } = await import(
  "../../src/sections/collection-showcase/schema"
);
let { proxy } = await import("../../src/proxy");

process.env.WEAVERSE_PROJECT_ID = "cart-fixture";
process.env.WEAVERSE_HOST = "https://fixture.weaverse.dev";
process.env.WEAVERSE_PUBLIC_API_BASE = "";
process.env.PUBLIC_STORE_DOMAIN = "";

let page;
let broken = false;
let requests = [];
let responseGate;
globalThis.fetch = async (input, init) => {
  let request = new Request(input, init);
  assert.equal(request.url, "https://fixture.weaverse.dev/api/public/project");
  requests.push(await request.json());
  await responseGate;
  return broken
    ? Response.json({ error: "Fixture Weaverse failure" })
    : Response.json({ page });
};

async function render(query = {}, theme = {}, onError) {
  let stream = await renderToReadableStream(
    createElement(
      WeaverseRoot,
      { theme },
      createElement(
        CartProvider,
        { initialData: cart instanceof Error ? undefined : { cart } },
        createElement(CartPage, { searchParams: Promise.resolve(query) }),
      ),
    ),
    { onError },
  );
  await stream.allReady;
  return new Response(stream).text();
}

let design = { isDesignMode: "true" };
let html = await render(
  {},
  {
    cartEmptyCopy: "Fixture empty message",
    cartContinueLabel: "Fixture continue",
    cartContinueLink: "/collections/fixture",
  },
);
assert.match(html, /data-cart-empty/);
assert.match(html, /data-cart-layout="empty"/);
assert.match(html, /<h1[^>]*>CART<\/h1>/);
assert.match(html, /Fixture empty message/);
assert.match(html, /href="\/collections\/fixture"[^>]*>Fixture continue/);
assert.doesNotMatch(
  html,
  /data-cart-sample|data-cart-preview|soundx-cart-composition"|aria-label="Breadcrumb"|data-cart-summary/,
);
assert.deepEqual(requests.at(-1).params, { type: "CUSTOM", handle: "cart" });

let sampleTheme = {
  cartVerticalPadding: "spacious",
  cartEnableDiscountCode: false,
  cartEnableDeliveryNote: false,
  cartShowPaymentIcons: false,
  pageWidth: 1600,
  buttonRadius: 5,
  cardRadius: 6,
  compactRadius: 7,
  cartEmptyCopy: "Draft empty message",
  cartContinueLabel: "Draft continue",
  cartContinueLink: "/collections/draft",
};
html = await render(
  { ...design, weaverseTemplateId: "draft-id", q: "private-shopper-query" },
  sampleTheme,
);
assert.match(html, /data-main-cart="true" data-padding="spacious"/);
assert.doesNotMatch(html, /data-cart-empty|Draft empty message|Draft continue/);
assert.match(html, /<h1[^>]*>Shopping Cart<\/h1>/);
assert.match(html, /aria-label="Breadcrumb"/);
assert.match(
  html,
  /<fieldset data-cart-preview="true"[^>]*><legend class="sr-only">Cart preview<\/legend>/,
);
assert.match(
  html,
  /<button[^>]*aria-pressed="false"[^>]*>Empty cart<\/button>/,
);
assert.match(
  html,
  /<button[^>]*aria-pressed="true"[^>]*>Sample cart<\/button>/,
);
assert.match(html, /data-cart-sample/);
assert.match(html, /data-cart-summary/);
assert.match(html, /soundx-cart-main-cart-fixture/);
assert.doesNotMatch(
  html,
  /<form|type="hidden"|href="\/(?:products|cart)|data-cart-payment-marks|data-cart-discounts|data-cart-note/,
);
assert.match(
  html,
  /<button[^>]*disabled[^>]*data-cart-checkout[^>]*>Proceed to Checkout/,
);
for (let line of SAMPLE_CART.lines) {
  assert.ok(
    existsSync(new URL(`../../public${line.image.url}`, import.meta.url)),
  );
  let row = html.match(
    new RegExp(`<div data-cart-line="${line.id}"[\\s\\S]*?</li>`),
  )[0];
  assert.ok(row.includes("cart-line-grid cart-line"));
  assert.ok(row.includes(line.title));
  assert.ok(row.includes(line.options[0].value));
  assert.ok(row.includes(`src="${line.image.url}"`));
  assert.match(
    row,
    new RegExp(`<input(?=[^>]*disabled)(?=[^>]*value="${line.quantity}")`),
  );
  let buttons = row.match(/<button[^>]*>/g);
  assert.equal(buttons.length, 3);
  assert.ok(
    buttons.every(
      (button) => /type="button"/.test(button) && /disabled/.test(button),
    ),
  );
  assert.ok(row.includes(`$${line.cost.totalAmount.amount}`));
  assert.equal(
    Number(line.cost.totalAmount.amount),
    Number(line.cost.amountPerQuantity.amount) * line.quantity,
  );
}
let unitPrices = [
  ...html.matchAll(/<div[^>]*data-cart-unit-price[^>]*>(.*?)<\/div>/g),
];
assert.ok(
  unitPrices.some(([, price]) => {
    let [, crossedOut, sale] =
      price.match(/<del[^>]*>([^<]+)<\/del>(.*)/) ?? [];
    return (
      crossedOut === "$159.00" && sale?.replace(/<[^>]*>/g, "") === "$129.00"
    );
  }),
  "The cart displays the regular price as crossed out and the sale price separately",
);
let sum = SAMPLE_CART.lines.reduce(
  (total, line) => total + Number(line.cost.totalAmount.amount),
  0,
);
for (let amount of [
  SAMPLE_CART.summary.cost.subtotalAmount,
  SAMPLE_CART.summary.cost.totalAmount,
]) {
  assert.equal(Number(amount.amount), sum);
}
assert.equal(html.match(/\$457\.00/g)?.length, 2);

let emptyStream = await renderToReadableStream(
  createElement(
    WeaverseRoot,
    { theme: sampleTheme },
    createElement(PreviewCartItems, { settings: sampleTheme }),
  ),
);
let emptyPanel = await new Response(emptyStream).text();
assert.match(emptyPanel, /data-cart-empty/);
assert.match(emptyPanel, /<h1[^>]*>CART<\/h1>/);
assert.match(emptyPanel, /Draft empty message/);
assert.match(emptyPanel, /href="\/collections\/draft"[^>]*>Draft continue/);
assert.doesNotMatch(emptyPanel, /data-cart-summary|data-cart-line|<form/);
for (let rule of [
  "--soundx-page-width: 1600px",
  "--soundx-button-radius: 5px",
  "--soundx-card-radius: 6px",
  "--soundx-compact-radius: 7px",
])
  assert.ok(html.includes(rule), rule);
assert.equal(
  requests.at(-1).url,
  "http://soundx.example/cart?isDesignMode=true&weaverseTemplateId=draft-id",
);
assert.doesNotMatch(
  await render({ isDesignMode: ["true", "false"] }),
  /data-cart-sample|data-cart-preview|soundx-cart-composition"/,
);
assert.ok(
  html.indexOf("data-main-cart") <
    html.indexOf('class="soundx-cart-composition"'),
);

let preview = { isPreviewMode: "true", sectionType: "collection-showcase" };
let requestCount = requests.length;
html = await render(preview);
assert.equal(requests.length, requestCount);
assert.match(html, /data-cart-empty/);
assert.match(html, />Your cart is empty<\/p>/);
assert.match(html, /href="\/collections"[^>]*>Start Shopping<\/a>/);
assert.match(html, /soundx-cart-showcase/);
assert.doesNotMatch(html, /data-cart-sample|data-cart-preview/);
let identity = clientRequestContext(
  await loadWeaversePage({
    type: "CUSTOM",
    pathname: "/cart",
    handle: "cart",
    searchParams: preview,
  }),
);
assert.equal(identity.pathname, "/cart");
assert.equal(identity.handle, "cart");
assert.equal(identity.isPreviewMode, true);
assert.equal(identity.searchParams.get("sectionType"), "collection-showcase");
for (let [type, handle, group, enabled] of [
  [identity.pageType, identity.handle, "body", true],
  ["CUSTOM", "search", "body", false],
  ["CUSTOM", undefined, "body", false],
  ["PRODUCT", "speaker", "body", true],
  ["CUSTOM", "cart", "footer", false],
]) {
  assert.equal(
    collectionShowcaseSchema.enabled({ page: { type, handle }, group }),
    enabled,
  );
}
let designPreview = await render({ ...preview, ...design });
assert.match(designPreview, /data-cart-sample/);
assert.match(
  designPreview,
  /<input(?=[^>]*disabled)(?=[^>]*placeholder="Discount code")/,
);
assert.match(designPreview, /<button[^>]*disabled[^>]*>Apply<\/button>/);
assert.match(designPreview, /<textarea[^>]*disabled/);
assert.match(designPreview, /<button[^>]*disabled[^>]*>Save<\/button>/);
assert.doesNotMatch(designPreview, /<form|type="hidden"/);
assert.match(designPreview, /data-cart-payment-marks/);

let items = [
  {
    id: "root",
    type: "main",
    data: {},
    children: [{ id: "showcase" }, { id: "deleted" }, { id: "hidden" }],
    childIds: ["showcase"],
  },
  {
    id: "showcase",
    type: "collection-showcase",
    data: { heading: "Authored showcase" },
  },
  {
    id: "deleted",
    type: "collection-showcase",
    data: { deleted: true, heading: "Deleted showcase" },
  },
  {
    id: "hidden",
    type: "collection-showcase",
    __hidden: true,
    data: { heading: "Hidden showcase" },
  },
];
page = { id: "published-cart", rootId: "root", items };
html = await render();
assert.match(html, /Authored showcase/);
assert.doesNotMatch(html, /Deleted showcase|Hidden showcase|data-cart-sample/);
let release;
responseGate = new Promise((resolve) => {
  release = resolve;
});
let streamed = await renderToReadableStream(
  createElement(
    WeaverseRoot,
    {},
    createElement(CartProvider, { initialData: { cart } }, [
      createElement(CartPage, {
        key: "cart",
        searchParams: Promise.resolve({}),
      }),
      createElement("footer", { key: "footer" }, "Theme footer"),
    ]),
  ),
);
let reader = streamed.getReader();
let decoder = new TextDecoder();
let shell = decoder.decode((await reader.read()).value);
assert.match(shell, /data-cart-state="loading"/);
assert.match(shell, /<footer>Theme footer<\/footer>/);
release();
responseGate = undefined;
let streamedPanels = "";
for (
  let chunk = await reader.read();
  !chunk.done;
  chunk = await reader.read()
) {
  streamedPanels += decoder.decode(chunk.value, { stream: true });
}
assert.match(
  streamedPanels,
  /<div hidden[^>]*><div[^>]*data-main-cart="true"[\s\S]*class="soundx-cart-composition"[\s\S]*Authored showcase/,
);
items[0].children = [];
html = await render(design);
assert.match(html, /data-wv-id="root"/);
assert.doesNotMatch(html, /Authored showcase/);

let amount = { amount: "40.00", currencyCode: "USD" };
cart = {
  id: "gid://shopify/Cart/fixture",
  checkoutUrl: "https://soundx.example/checkout/fixture",
  totalQuantity: 1,
  discountCodes: [],
  discountApplications: [],
  note: "",
  cost: {
    subtotalAmount: amount,
    totalAmount: amount,
    checkoutChargeAmount: amount,
  },
  lines: {
    nodes: [
      {
        id: "gid://shopify/CartLine/fixture",
        quantity: 1,
        merchandise: { product: { title: "Live cart line", handle: "live" } },
        cost: {
          amountPerQuantity: amount,
          subtotalAmount: amount,
          totalAmount: amount,
        },
      },
    ],
  },
};
for (let query of [{}, design]) {
  html = await render(query);
  assert.match(html, /Live cart line/);
  assert.match(html, /href="https:\/\/soundx\.example\/checkout\/fixture"/);
  assert.match(
    html,
    /<form[^>]*data-cart-line="gid:\/\/shopify\/CartLine\/fixture"/,
  );
  for (let name of ["intent", "lineId", "quantity", "discountCode", "note"]) {
    assert.ok(html.includes(`name="${name}"`), name);
  }
  assert.match(
    html,
    /<button value="set" type="submit" hidden="" name="intent"/,
  );
  assert.match(html, /href="\/products\/live"/);
  assert.doesNotMatch(html, /data-cart-sample|sample-headphones/);
  if (query === design) {
    assert.equal(html.match(/aria-pressed="false"/g)?.length, 2);
    assert.match(html, /data-cart-preview/);
  } else {
    assert.doesNotMatch(html, /data-cart-preview/);
  }
}
broken = true;
html = await render();
assert.match(html, /Live cart line/);
assert.match(html, /data-cart-checkout/);
assert.doesNotMatch(html, /soundx-cart-composition"|Fixture Weaverse failure/);
broken = false;
items[0].children = [{ id: "showcase" }];
items[1].data.heading = 123;
let renderErrors = [];
html = await render({}, {}, (error) => {
  renderErrors.push(error);
});
assert.equal(renderErrors.length, 1);
assert.match(html, /Live cart line/);
assert.match(html, /data-cart-checkout/);
items[0].children = [];
cart = new Error("Fixture cart failure");
html = await render();
assert.match(html, /<div[^>]*data-cart-state="error"/);
assert.doesNotMatch(html, /data-cart-sample|data-cart-preview/);
html = await render(design);
assert.match(html, /data-cart-sample/);
assert.doesNotMatch(html, /<div[^>]*data-cart-state="error"|<form/);

let proxyHeaders = {
  "x-soundx-studio-path": "/search",
  "x-soundx-search-studio": "isDesignMode=false",
};
let forwarded = await proxy(
  new NextRequest(
    "https://soundx.example/cart?isDesignMode=true&weaverseTemplateId=draft-id&shopper=private",
    { headers: proxyHeaders },
  ),
);
assert.equal(
  forwarded.headers.get("x-middleware-request-x-soundx-studio-path"),
  "/cart",
);
assert.equal(
  forwarded.headers.get("x-middleware-request-x-soundx-search-studio"),
  "isDesignMode=true&weaverseTemplateId=draft-id",
);
let other = await proxy(
  new NextRequest("https://soundx.example/products/speaker", {
    headers: proxyHeaders,
  }),
);
assert.equal(
  other.headers.get("x-middleware-request-x-soundx-studio-path"),
  null,
);
assert.equal(
  other.headers.get("x-middleware-request-x-soundx-search-studio"),
  null,
);
