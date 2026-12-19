import { mock } from "bun:test";
import assert from "node:assert/strict";

mock.module("server-only", () => ({}));

let url = "https://shop.example/products/arc-one";
let requestHeaders = new Headers({
  origin: "https://shop.example",
  host: "shop.example",
  referer: url,
});
let locale = { country: "VN", language: "EN" };
let writes = [];
let reads = [];
let accepted;
let responseStatus = "accepted";
let productId = "gid://shopify/Product/42";
let widgetResult = { status: "unavailable" };

mock.module("next/headers", () => ({ headers: async () => requestHeaders }));
mock.module("../../src/lib/storefront/shopify/localization.ts", () => ({
  readStorefrontLocale: async (search) => {
    assert.equal(search.get("country"), "VN");
    return locale;
  },
}));
mock.module("../../src/lib/storefront/shopify/client.ts", () => ({
  createShopifyReadClient(_request, appliedLocale) {
    assert.equal(appliedLocale, locale);
    return {
      graphql: async (_query, { variables }) => {
        assert.deepEqual(variables, { handle: "arc-one" });
        return { data: { product: { id: productId } } };
      },
    };
  },
}));
let submission = await import(
  "../../src/lib/storefront/reviews/review-submission.ts"
);
mock.module("../../src/lib/storefront/reviews/review-submission.ts", () => ({
  ...submission,
  async sendReview(input) {
    writes.push(input);
    if (accepted) await accepted;
    return { status: responseStatus };
  },
}));
mock.module(
  "../../src/lib/storefront/reviews/product-review-widget.ts",
  () => ({
    readProductReviews: async (id, page) => {
      reads.push({ id, page });
      return widgetResult;
    },
  }),
);

process.env.PUBLIC_STORE_DOMAIN = "synthetic.myshopify.com";
process.env.PRIVATE_STOREFRONT_API_TOKEN = "synthetic-private-token";
process.env.JUDGEME_PUBLIC_API_TOKEN = "synthetic-widget-token";
process.env.JUDGEME_WEB_REVIEWS_ENABLED = "";
process.env.VERCEL_ENV = "";

let { submitProductReview } = await import(
  "../../src/app/products/[handle]/review-actions.ts"
);
let { loadProductReviewsData } = await import(
  "../../src/lib/weaverse/product-reviews-data.ts"
);

function form(rating = "5", body = "Clear sound", email = "jane@example.com") {
  let values = new FormData();
  values.set("rating", rating);
  values.set("name", "Jane Example");
  values.set("email", email);
  values.set("body", body);
  values.set("productId", "gid://shopify/ProductVariant/5");
  return values;
}

assert.deepEqual(await submitProductReview("arc-one", false, form()), {
  status: "unavailable",
});
assert.deepEqual(await submitProductReview("arc-one", true, form()), {
  status: "preview",
});
assert.deepEqual(await submitProductReview("arc-one", true, form("4.5")), {
  status: "invalid",
  fields: ["rating"],
});
assert.deepEqual(writes, []);

process.env.JUDGEME_WEB_REVIEWS_ENABLED = "true";
requestHeaders.set("origin", "https://outside.example");
assert.deepEqual(await submitProductReview("arc-one", false, form()), {
  status: "failed",
});
requestHeaders.set("origin", "https://shop.example");
requestHeaders.set("referer", `${url}?country=VN&isDesignMode=true`);
assert.deepEqual(await submitProductReview("arc-one", false, form()), {
  status: "preview",
});
requestHeaders.set("referer", `${url}?country=VN`);
assert.deepEqual(await submitProductReview("another-product", false, form()), {
  status: "failed",
});
assert.deepEqual(writes, []);

let release;
accepted = new Promise((resolve) => {
  release = resolve;
});
let first = submitProductReview("arc-one", false, form());
assert.deepEqual(await submitProductReview("arc-one", false, form()), {
  status: "limited",
});
release();
assert.deepEqual(await first, { status: "accepted" });
assert.equal(writes.length, 1);
assert.equal(writes[0].shopDomain, "synthetic.myshopify.com");
assert.equal(writes[0].productId, "gid://shopify/Product/42");
assert.deepEqual(await submitProductReview("arc-one", false, form()), {
  status: "limited",
});

responseStatus = "uncertain";
assert.deepEqual(
  await submitProductReview("arc-one", false, form("4", "A second draft")),
  { status: "uncertain" },
);
assert.deepEqual(
  await submitProductReview("arc-one", false, form("4", "A second draft")),
  { status: "limited" },
);
productId = "gid://shopify/ProductVariant/7";
assert.deepEqual(
  await submitProductReview(
    "arc-one",
    false,
    form("4", "Another draft", "other@example.com"),
  ),
  { status: "unavailable" },
);
assert.equal(writes.length, 2);

let review = { id: "reviews", type: "customer-reviews", data: {} };
let product = { id: "gid://shopify/Product/42", handle: "arc-one" };
let layout = (children, configs = undefined) => ({
  configs,
  page: {
    id: "page",
    rootId: "root",
    items: [{ id: "root", type: "main", children }, review],
  },
});
let search = new URLSearchParams("reviews_page=2");
assert.equal(
  await loadProductReviewsData(product, layout([]), search),
  undefined,
);
review.data.__hidden = true;
assert.equal(
  await loadProductReviewsData(product, layout([{ id: "reviews" }]), search),
  undefined,
);
assert.deepEqual(reads, []);
review.data.__hidden = false;
let visible = layout([{ id: "reviews" }]);
let data = await loadProductReviewsData(product, visible, search);
assert.equal(data.result.status, "unavailable");
assert.deepEqual(reads, [{ id: product.id, page: 2 }]);

let preview = await loadProductReviewsData(
  product,
  layout([], { isDesignMode: true }),
  search,
);
assert.equal(preview.preview, true);
assert.equal(preview.result.summary.total, 15);
assert.equal(preview.result.reviews[0].id, "studio-review-6");
assert.equal(preview.result.totalPages, 3);
assert.equal(reads.length, 1);

let { GET } = await import(
  "../../src/app/api/product-reviews/[handle]/route.ts"
);
let publications = {
  status: "ready",
  summary: { average: 4.5, total: 6, counts: [5, 0, 1, 0, 0] },
  reviews: [
    {
      id: "new-public-id",
      rating: 3,
      name: "Shopper",
      body: "Published review",
      createdAt: "2026-12-17T00:00:00.000Z",
    },
  ],
  page: 2,
  totalPages: 2,
};
productId = product.id;
let refresh = () =>
  GET(
    new Request(
      "https://shop.example/api/product-reviews/arc-one?country=VN&language=EN&reviews_page=2",
    ),
    { params: Promise.resolve({ handle: "arc-one" }) },
  );
assert.equal((await refresh()).status, 503);
widgetResult = publications;
let refreshed = await refresh();
assert.equal(refreshed.status, 200);
assert.equal(refreshed.headers.get("Cache-Control"), "no-store");
assert.deepEqual(await refreshed.json(), publications);
// The next public read replaces the list, even when moderation lowers the count.
widgetResult = {
  ...publications,
  summary: { average: 5, total: 5, counts: [5, 0, 0, 0, 0] },
  reviews: Array.from({ length: 5 }, (_, index) => ({
    ...publications.reviews[0],
    id: `existing-public-id-${index}`,
    rating: 5,
    body: "An older public review",
  })),
  page: 1,
  totalPages: 1,
};
let afterModeration = await refresh();
assert.equal(afterModeration.status, 200);
assert.deepEqual(await afterModeration.json(), widgetResult);
assert.deepEqual(
  reads,
  Array.from({ length: 4 }, () => ({ id: product.id, page: 2 })),
);
assert.equal(writes.length, 2);
