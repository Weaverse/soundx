import assert from "node:assert/strict";
import { test } from "node:test";
import { withStorefrontLocale } from "../src/lib/storefront/locale-href";
import {
  searchBrowseParams,
  searchForwardedParams,
} from "../src/lib/storefront/search-browse-url";
import {
  marketApplyHref,
  marketReturnUrl,
  selectedMarketParams,
} from "../src/lib/storefront/market-selection";

const ORIGIN = "https://soundx.test";
const US = { country: "US", language: "EN", currency: "USD" };

void test("Apply retains browse selections and Studio options but drops cursors and previous currency bounds", () => {
  let original = marketReturnUrl(
    "/collections/audio?variant=123&filter.v.option.color=black&sort=price-asc&after=stale&before=stale&filter.v.price.gte=10&filter.v.price.lte=100&weaverseProjectId=demo#grid",
    ORIGIN,
  );
  assert.ok(original);
  let next = marketApplyHref(original, US, {
    country: "VN",
    language: "EN",
    currency: "VND",
  });
  assert.equal(
    next,
    "/collections/audio?variant=123&filter.v.option.color=black&sort=price-asc&weaverseProjectId=demo&country=VN&language=EN#grid",
  );
});

void test("Changing language retains price bounds in the same currency", () => {
  let original = new URL(
    "/search?q=speaker&filter.v.price.lte=100&after=stale",
    ORIGIN,
  );
  assert.equal(
    marketApplyHref(original, US, { ...US, language: "FR" }),
    "/search?q=speaker&filter.v.price.lte=100&country=US&language=FR",
  );
});

void test("An ambiguous country is ignored consistently and return paths cannot leave the storefront", () => {
  let params = new URLSearchParams("country=US&country=VN&language=VI");
  assert.equal(selectedMarketParams(params).toString(), "language=VI");
  assert.equal(marketReturnUrl("/\\external.test", ORIGIN), null);
  assert.equal(marketReturnUrl("/api/cart", ORIGIN), null);
});

void test("Storefront links keep selected market, destination options and fragments", () => {
  let market = new URLSearchParams("country=VN&language=EN");
  assert.equal(
    withStorefrontLocale(
      "/products/headphones?variant=1&pr_seq=xy#details",
      market,
    ),
    "/products/headphones?variant=1&pr_seq=xy&country=VN&language=EN#details",
  );
  for (let href of [
    "/products/headphones?country=US&language=EN",
    "/account/authorize?code=one",
    "/api/cart",
    "https://example.com/checkout",
    "//example.com/products",
  ])
    assert.equal(withStorefrontLocale(href, market), href);
});

void test("Search keeps locale and attribution in browsing and native GET forms", () => {
  let params = new URLSearchParams(
    "q=audio&after=next&sort_by=price-ascending&country=VN&language=EN&pr_seq=one&isDesignMode=true&ignored=other",
  );
  assert.deepEqual(searchForwardedParams(params), [
    ["pr_seq", "one"],
    ["isDesignMode", "true"],
    ["country", "VN"],
    ["language", "EN"],
  ]);
  assert.equal(searchBrowseParams(params).get("country"), "VN");
  assert.equal(searchBrowseParams(params).get("after"), "next");
  assert.equal(searchBrowseParams(params).has("ignored"), false);
});
