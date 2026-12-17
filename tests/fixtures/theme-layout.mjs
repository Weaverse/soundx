import { mock } from "bun:test";
import assert from "node:assert/strict";
import { Suspense } from "react";

function StubComponent() {
  return null;
}

let dynamic = false;
let menus = 0;
let projectId = null;
let requestHeaders = new Headers({
  "x-storefront-url": "https://soundx.test/?country=VN&language=VI",
});
let themeRequests = [];
mock.module("next/cache", () => ({
  io: async () => {
    dynamic = true;
  },
}));
mock.module("next/headers", () => ({
  headers: async () => {
    assert.equal(dynamic, true);
    return requestHeaders;
  },
}));
mock.module("../../src/lib/storefront/shopify/localization.ts", () => ({
  readCachedStorefrontLocalization: async () => {
    assert.equal(dynamic, true);
    return {};
  },
  readStorefrontLocale: async () => undefined,
  marketSnapshot: (_localization, params) => ({
    applied: {
      country: params.get("country"),
      language: "EN",
      currency: "VND",
    },
    countries: [],
  }),
}));
mock.module("next/font/local", () => ({
  default: () => ({ variable: "test-font" }),
}));
mock.module("@weaverse/hydrogen/next", () => ({
  WeaverseNextStudioConnect: StubComponent,
}));
mock.module("../../src/lib/weaverse/server.ts", () => ({
  weaverseProjectId: () => projectId,
  loadWeaverseThemeSettings: async (options) => {
    assert.equal(
      dynamic,
      true,
      "The boundary must precede even an unconfigured theme loader",
    );
    themeRequests.push(options);
    return projectId ? { theme: { cartVerticalPadding: "compact" } } : null;
  },
}));
mock.module("../../src/lib/storefront/shopify/navigation.ts", () => ({
  readShopifyNavigationOrEmpty: async () => {
    assert.equal(dynamic, true);
    menus++;
    return [];
  },
}));
mock.module("../../src/lib/storefront/shopify/cart.ts", () => ({
  readCart: async () => null,
}));
mock.module("../../src/components/cart/cart-drawer.tsx", () => ({
  CartDrawer: StubComponent,
}));
for (let path of [
  "../../src/components/announcement-bar/connected.tsx",
  "../../src/components/header/connected.tsx",
  "../../src/components/footer/connected.tsx",
])
  mock.module(path, () => ({ default: StubComponent }));
mock.module("../../src/lib/weaverse/root.tsx", () => ({
  WeaverseRoot: StubComponent,
}));

let { default: RootLayout } = await import("../../src/app/layout.tsx");
let html = RootLayout({ children: "page" });
let body = html.props.children;
let suspense = body.props.children.find((element) => element.type === Suspense);
assert.ok(suspense, "Request-time layout remains under Suspense");
let themeLayout = suspense.props.children;
let result = await themeLayout.type(themeLayout.props);
assert.equal(result.props.initialQuery, "country=VN&language=VI");
assert.equal(result.props.initial.applied.language, "EN");
let footer = result.props.children.props.children.props.children.at(-1);
assert.equal(dynamic, true);
assert.equal(menus, 3);
assert.equal(footer.props.copyrightYear, new Date().getFullYear());
assert.deepEqual(footer.props.legalMenu, []);
assert.deepEqual(themeRequests[0], { type: "INDEX", pathname: "/" });

projectId = "fixture-project";
for (let pathname of ["/cart", "/search", "/about"]) {
  requestHeaders = new Headers({
    "x-soundx-studio-path": pathname,
    "x-soundx-search-studio":
      "isDesignMode=true&weaverseVersion=1&weaverseVersion=2&q=private",
  });
  let result = await themeLayout.type(themeLayout.props);
  assert.equal(
    result.props.children.props.theme.cartVerticalPadding,
    "compact",
  );
  assert.deepEqual(themeRequests.at(-1), {
    type: "CUSTOM",
    pathname,
    handle: pathname === "/search" ? undefined : pathname.slice(1),
    searchParams: { isDesignMode: ["true"], weaverseVersion: ["1", "2"] },
  });
}
