import { mock } from "bun:test";
import assert from "node:assert/strict";

mock.module("server-only", () => ({}));

let { readProductReviews } = await import(
  "../../src/lib/storefront/reviews/product-review-widget"
);
let { sendReview, validateReview } = await import(
  "../../src/lib/storefront/reviews/review-submission"
);

let shopDomain = "fixture.myshopify.com";
let productId = "gid://shopify/Product/123456";
let publicToken = "public-fixture-token";
let reviewIds = Array.from(
  { length: 11 },
  (_, i) => `ab12cdef-1111-4222-8333-${String(i).padStart(12, "0")}`,
);
let ratingCounts = [7, 3, 0, 0, 1];
let submittedAt = "2026-12-17T04:38:50.974Z";
let calls = [];

process.env.PUBLIC_STORE_DOMAIN = shopDomain;
process.env.PRIVATE_STOREFRONT_API_TOKEN = "private-storefront-fixture-token";
delete process.env.JUDGEME_PUBLIC_API_TOKEN;

// Exact envelopes observed from the public Widget API: HTML has numeric
// product_external_id and a widget string; JSON requests can omit product ID.
function widget({ ids, counts = ratingCounts, perPage = 5 }) {
  let total = counts.reduce((sum, count) => sum + count, 0);
  let average = total ? "4.36" : "0.00";
  return `<div class='jdgm-rev-widg' data-average-rating='${average}' data-number-of-reviews='${total}'>
    <div class='jdgm-histogram jdgm-temp-hidden'>${counts
      .map(
        (count, i) =>
          `<div class='jdgm-histogram__row' data-rating='${5 - i}' data-frequency='${count}'></div>`,
      )
      .join(
        "",
      )}<div class='jdgm-histogram__row jdgm-histogram__clear-filter' data-rating=null></div></div>
    <div class='jdgm-rev-widg__reviews'>${ids
      .map(
        (id) =>
          `<div class='jdgm-rev jdgm-divider-top' data-review-id='${id}'></div>`,
      )
      .join("")}</div>
    <div class='jdgm-paginate' data-per-page='${perPage}'></div>
  </div>`;
}

function providerRow(id, overrides = {}) {
  return {
    uuid: id,
    reviewer_name: "Reader X.",
    reviewer_email: "private@example.invalid",
    name: "Private Full Name",
    email: "private@example.invalid",
    ip_addr: "192.0.2.1",
    rating: 5,
    title: "Not the review body",
    body: "Loved it & would recommend. <b>Great sound.</b><script>alert(1)</script>",
    body_html: "<p>Must not read HTML</p>",
    created_at: submittedAt,
    pictures_urls: ["https://fixture.invalid/review.jpg"],
    ...overrides,
  };
}

function liveShape(page, json) {
  let ids = reviewIds.slice((page - 1) * 5, page * 5);
  return json
    ? {
        current_page: page,
        total_pages: 3,
        per_page: 5,
        reviews: ids.map((id) => providerRow(id)).reverse(),
      }
    : { product_external_id: 123456, widget: widget({ ids }) };
}

let reply = (page, json) => Response.json(liveShape(page, json));
globalThis.fetch = async (input, init) => {
  let request = new Request(input, init);
  let url = new URL(request.url);
  calls.push(request);
  return reply(
    Number(url.searchParams.get("page")),
    url.searchParams.has("json_request"),
  );
};

assert.deepEqual(await readProductReviews(productId, 1), {
  status: "unconfigured",
});
assert.equal(calls.length, 0);
process.env.JUDGEME_PUBLIC_API_TOKEN = ` ${publicToken} `;
assert.deepEqual(
  await readProductReviews("gid://shopify/ProductVariant/123456", 1),
  { status: "unavailable" },
);
assert.equal(calls.length, 0);

let result = await readProductReviews(productId, 1);
assert.equal(result.status, "ready");
assert.deepEqual(result.summary, {
  average: 4.36,
  total: 11,
  counts: ratingCounts,
});
assert.equal(result.page, 1);
assert.equal(result.totalPages, 3);
assert.deepEqual(
  result.reviews,
  reviewIds.slice(0, 5).map((id) => ({
    id,
    name: "Reader X.",
    rating: 5,
    body: "Loved it & would recommend. Great sound.",
    createdAt: submittedAt,
  })),
);
assert.equal(calls.length, 2);
for (let [index, request] of calls.entries()) {
  let url = new URL(request.url);
  assert.equal(
    `${url.origin}${url.pathname}`,
    "https://api.judge.me/api/v1/widgets/product_review",
  );
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    shop_domain: shopDomain,
    external_id: "123456",
    per_page: "5",
    page: "1",
    ...(index ? { json_request: "true" } : {}),
  });
  assert.equal(request.method, "GET");
  assert.equal(request.headers.get("x-api-token"), publicToken);
  assert.equal(request.cache, "no-store");
  assert.equal(request.redirect, "error");
}

calls.length = 0;
let last = await readProductReviews(productId, 99);
assert.equal(last.status, "ready");
assert.equal(last.page, 3);
assert.deepEqual(
  last.reviews.map(({ id }) => id),
  [reviewIds[10]],
);
assert.deepEqual(
  calls.map(({ url }) => new URL(url).searchParams.get("page")),
  ["99", "3", "3"],
);

calls.length = 0;
reply = () =>
  Response.json({
    product_external_id: "123456",
    widget: widget({ ids: [], counts: [0, 0, 0, 0, 0] }),
  });
assert.deepEqual(await readProductReviews(productId, 1), {
  status: "ready",
  summary: { average: 0, total: 0, counts: [0, 0, 0, 0, 0] },
  reviews: [],
  page: 1,
  totalPages: 0,
});
assert.equal(calls.length, 1);

let firstPage = liveShape(1, false);
for (let broken of [
  new Response(null, { status: 502 }),
  new Response("not JSON"),
  Response.json({ ...firstPage, product_external_id: 123457 }),
  Response.json({ widget: firstPage.widget }),
  Response.json({ ...firstPage, widget: widget({ ids: [], counts: [0] }) }),
  Response.json({ ...firstPage, widget: widget({ ids: [], perPage: 10 }) }),
  Response.json({ ...firstPage, widget: widget({ ids: [] }) }),
]) {
  calls.length = 0;
  reply = () => broken;
  assert.deepEqual(await readProductReviews(productId, 1), {
    status: "unavailable",
  });
  assert.equal(calls.length, 1);
}

let secondPage = liveShape(2, true);
for (let broken of [
  { ...secondPage, product_external_id: 123457 },
  { ...secondPage, current_page: 1 },
  { ...secondPage, total_pages: 1 },
  { ...secondPage, per_page: 10 },
  { ...secondPage, reviews: [] },
  ...[
    { uuid: reviewIds[0] },
    { uuid: secondPage.reviews[1].uuid },
    { product_external_id: 123457 },
    { hidden: true },
    { published: false },
    { reviewer_name: undefined },
    { rating: "5" },
    { created_at: "2026-02-31T03:00:00Z" },
  ].map((mutation) => ({
    ...secondPage,
    reviews: [
      { ...secondPage.reviews[0], ...mutation },
      ...secondPage.reviews.slice(1),
    ],
  })),
]) {
  reply = (_, json) => Response.json(json ? broken : liveShape(2, false));
  assert.deepEqual(await readProductReviews(productId, 2), {
    status: "unavailable",
  });
}

reply = (_, json) =>
  Response.json(
    json
      ? {
          ...secondPage,
          reviews: [
            {
              ...secondPage.reviews[0],
              reviewer_name: "not-public@example.invalid",
            },
            ...secondPage.reviews.slice(1),
          ],
        }
      : liveShape(2, false),
  );
let privacy = await readProductReviews(productId, 2);
assert.equal(privacy.status, "ready");
assert.equal(privacy.reviews[4].name, "");
assert.doesNotMatch(
  JSON.stringify(privacy),
  /@example\.invalid|Private Full Name/,
);

function form(overrides = {}) {
  let data = new FormData();
  for (let [field, value] of Object.entries({
    rating: "5",
    name: " Reader Example ",
    email: " Reader@EXAMPLE.INVALID ",
    body: " Review line one.\nSecond line. ",
    id: "999999",
    shop_domain: "attacker.invalid",
    ip_addr: "192.0.2.2",
    ...overrides,
  })) {
    data.set(field, value);
  }
  return data;
}

assert.deepEqual(validateReview(new FormData()), {
  status: "invalid",
  fields: ["rating", "name", "email", "body"],
});
assert.deepEqual(
  validateReview(
    form({
      rating: "5.0",
      name: "a".repeat(101),
      email: "first@example.invalid,second@example.invalid",
      body: "a".repeat(5001),
    }),
  ),
  { status: "invalid", fields: ["rating", "name", "email", "body"] },
);
assert.deepEqual(
  validateReview(form({ name: new File(["name"], "name.txt") })),
  { status: "invalid", fields: ["name"] },
);
let duplicate = form();
duplicate.append("rating", "1");
assert.deepEqual(validateReview(duplicate), {
  status: "invalid",
  fields: ["rating"],
});
let validated = validateReview(form());
assert.deepEqual(validated, {
  status: "valid",
  values: {
    rating: 5,
    name: "Reader Example",
    email: "reader@example.invalid",
    body: "Review line one.\nSecond line.",
  },
});

calls.length = 0;
let submissionReply = new Response(null, { status: 200 });
let fetcher = async (input, init) => {
  calls.push(new Request(input, init));
  assert.ok(init.signal);
  if (submissionReply instanceof Error) throw submissionReply;
  return submissionReply;
};
let submit = (options = {}) =>
  sendReview({
    shopDomain,
    productId,
    values: validated.values,
    fetcher,
    ...options,
  });

for (let options of [
  { shopDomain: "fixture.myshopify.com@elsewhere.invalid" },
  { productId: "gid://shopify/ProductVariant/123456" },
  { productId: "gid://shopify/Product/9007199254740993" },
]) {
  assert.deepEqual(await submit(options), { status: "failed" });
}
assert.equal(calls.length, 0);
assert.deepEqual(await submit(), { status: "uncertain" });
assert.equal(calls.length, 1);
let [request] = calls;
assert.equal(request.url, "https://api.judge.me/api/v1/reviews");
assert.equal(request.method, "POST");
assert.equal(request.headers.get("content-type"), "application/json");
assert.equal(request.headers.get("x-api-token"), null);
assert.equal(request.cache, "no-store");
assert.equal(request.redirect, "error");
assert.deepEqual(await request.json(), {
  shop_domain: shopDomain,
  platform: "shopify",
  id: 123456,
  ...validated.values,
  reviewer_name_format: "last_initial",
});

for (let [response, status] of [
  // POST OpenAPI defines 200 without a body. No generic 2xx payload confirms
  // creation; the modal uses other_products only for its recommendations.
  [new Response(null, { status: 204 }), "uncertain"],
  [new Response("not JSON"), "uncertain"],
  [
    Response.json({ message: "Thanks", success: true, other_products: [] }),
    "uncertain",
  ],
  [Response.json({ errors: ["validation"] }, { status: 422 }), "failed"],
  [new Response(null, { status: 403 }), "failed"],
  [new Response(null, { status: 429 }), "failed"],
  [new Response(null, { status: 408 }), "uncertain"],
  [new Response(null, { status: 503 }), "uncertain"],
  [new Error("Network timeout"), "uncertain"],
]) {
  submissionReply = response;
  calls.length = 0;
  assert.deepEqual(await submit(), { status });
  assert.equal(calls.length, 1);
}
