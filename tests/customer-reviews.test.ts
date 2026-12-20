import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import {
  PathnameContext,
  SearchParamsContext,
} from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ProductReviewsContext } from "../src/lib/storefront/reviews/product-reviews-types";
import { WeaversePage } from "../src/lib/weaverse/page";
import { ProductReviewsProvider } from "../src/sections/customer-reviews/context";

function render(
  result: ProductReviewsContext["result"],
  children: { id: string }[],
) {
  let page = createElement(WeaversePage, {
    projectId: "test-project",
    data: {
      configs: {
        requestInfo: {
          pathname: "/products/arc-one",
          pageType: "PRODUCT",
          handle: "arc-one",
        },
      },
      page: {
        id: "product-page",
        rootId: "root",
        items: [
          { id: "root", type: "main", data: {}, children },
          {
            id: "reviews",
            type: "customer-reviews",
            data: {
              heading: "Listening notes",
              headingLevel: "h3",
              description: "",
              showWriteReview: false,
            },
          },
        ],
      },
    },
  });
  let content = createElement(
    ProductReviewsProvider,
    { value: { handle: "arc-one", preview: false, canSubmit: true, result } },
    page,
  );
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
      createElement(
        PathnameContext.Provider,
        { value: "/products/arc-one" },
        createElement(
          SearchParamsContext.Provider,
          { value: new URLSearchParams() },
          content,
        ),
      ),
    ),
  );
}

test("authored reviews render under the chosen semantic heading and honor section removal and missing configuration", () => {
  let children = [{ id: "reviews" }];
  let result: Extract<ProductReviewsContext["result"], { status: "ready" }> = {
    status: "ready",
    summary: { average: 5, total: 1, counts: [1, 0, 0, 0, 0] },
    page: 1,
    totalPages: 1,
    reviews: [
      {
        id: "first",
        name: "Alex A.",
        body: "A <strong>literal</strong> review",
        rating: 5,
        createdAt: "2025-10-28T07:00:00.000Z",
      },
    ],
  };
  let html = render(result, children);
  assert.match(html, /<section[^>]+data-wv-id="reviews"/);
  assert.match(html, /<h3[^>]*>Listening notes<\/h3>/);
  assert.match(html, /A &lt;strong&gt;literal&lt;\/strong&gt; review/);
  assert.doesNotMatch(
    html,
    /Read what our customers|Write a Review|aria-current="page"/i,
  );
  assert.doesNotMatch(render(result, []), /Listening notes/);
  assert.doesNotMatch(
    render({ status: "unconfigured" }, children),
    /Listening notes/,
  );
});

test("PDP review reads and submission enforce visibility, product identity, preview isolation, and duplicate control", () => {
  execFileSync(
    process.execPath,
    ["tests/fixtures/customer-reviews-route.mjs"],
    {
      timeout: 15000,
      stdio: "pipe",
    },
  );
});
