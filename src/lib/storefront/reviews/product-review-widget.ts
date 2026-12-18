import "server-only";

import sanitizeHtml from "sanitize-html";
import { readShopifyEnv } from "../shopify/env";
import {
  type ProductReviewsResult,
  REVIEW_PAGE_SIZE,
  type ReviewRow,
  type ReviewSummary,
} from "./product-reviews-types";

const WIDGET_URL = "https://api.judge.me/api/v1/widgets/product_review";
const WIDGET_TIMEOUT_MS = 3500;
const REVIEW_ID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const TEXT_ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">" };

type WidgetPage = { summary: ReviewSummary; ids: string[] };

export async function readProductReviews(
  productId: string,
  page: number,
): Promise<ProductReviewsResult> {
  let token = process.env.JUDGEME_PUBLIC_API_TOKEN?.trim();
  if (!token) return { status: "unconfigured" };

  let shopDomain: string;
  try {
    shopDomain = readShopifyEnv().storeDomain;
  } catch {
    return { status: "unconfigured" };
  }

  let externalId = /^gid:\/\/shopify\/Product\/([1-9]\d*)$/.exec(
    productId,
  )?.[1];
  if (!externalId) return { status: "unavailable" };
  let requestedPage = Number.isSafeInteger(page) && page > 0 ? page : 1;
  let url = new URL(WIDGET_URL);
  url.searchParams.set("shop_domain", shopDomain);
  url.searchParams.set("external_id", externalId);
  url.searchParams.set("per_page", String(REVIEW_PAGE_SIZE));
  let options: RequestInit = {
    cache: "no-store",
    headers: { "X-Api-Token": token, Accept: "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(WIDGET_TIMEOUT_MS),
  };

  try {
    url.searchParams.set("page", String(requestedPage));
    let widget = readWidget(await getWidget(url, options), externalId);
    if (!widget) return { status: "unavailable" };

    let totalPages = Math.ceil(widget.summary.total / REVIEW_PAGE_SIZE);
    if (!totalPages) {
      return {
        status: "ready",
        summary: widget.summary,
        reviews: [],
        page: 1,
        totalPages: 0,
      };
    }

    let currentPage = Math.min(requestedPage, totalPages);
    if (currentPage !== requestedPage) {
      url.searchParams.set("page", String(currentPage));
      widget = readWidget(await getWidget(url, options), externalId);
      if (!widget) return { status: "unavailable" };
      totalPages = Math.ceil(widget.summary.total / REVIEW_PAGE_SIZE);
      if (currentPage > totalPages) return { status: "unavailable" };
    }

    let expectedRows = Math.min(
      REVIEW_PAGE_SIZE,
      widget.summary.total - (currentPage - 1) * REVIEW_PAGE_SIZE,
    );
    if (widget.ids.length !== expectedRows) return { status: "unavailable" };

    // The public HTML is product-scoped and includes the full histogram.
    // JSON can omit product_external_id, so bind its public reviewer_name
    // and body fields to the IDs in the verified HTML.
    url.searchParams.set("json_request", "true");
    let json = await getWidget(url, options);
    if (
      typeof json !== "object" ||
      json === null ||
      ("product_external_id" in json &&
        !matchesProduct(json.product_external_id, externalId)) ||
      !("current_page" in json) ||
      json.current_page !== currentPage ||
      !("total_pages" in json) ||
      json.total_pages !== totalPages ||
      !("per_page" in json) ||
      json.per_page !== REVIEW_PAGE_SIZE ||
      !("reviews" in json) ||
      !Array.isArray(json.reviews) ||
      json.reviews.length !== expectedRows
    ) {
      return { status: "unavailable" };
    }

    let rows = new Map<string, ReviewRow>();
    for (let value of json.reviews) {
      let row = readRow(value, externalId);
      if (!row || rows.has(row.id)) return { status: "unavailable" };
      rows.set(row.id, row);
    }
    let reviews: ReviewRow[] = [];
    for (let id of widget.ids) {
      let row = rows.get(id);
      if (!row) return { status: "unavailable" };
      reviews.push(row);
    }
    return {
      status: "ready",
      summary: widget.summary,
      reviews,
      page: currentPage,
      totalPages,
    };
  } catch {
    return { status: "unavailable" };
  }
}

async function getWidget(url: URL, options: RequestInit): Promise<unknown> {
  let response = await fetch(url, options);
  return response.ok ? response.json() : null;
}

function matchesProduct(value: unknown, externalId: string): boolean {
  return (
    value === externalId ||
    (typeof value === "number" &&
      Number.isSafeInteger(value) &&
      String(value) === externalId)
  );
}

function readWidget(value: unknown, externalId: string): WidgetPage | null {
  if (
    typeof value !== "object" ||
    value === null ||
    !("product_external_id" in value) ||
    !matchesProduct(value.product_external_id, externalId) ||
    !("widget" in value) ||
    typeof value.widget !== "string"
  ) {
    return null;
  }

  let total = NaN;
  let average = NaN;
  let perPage = NaN;
  let ids: string[] = [];
  let counts: [number, number, number, number, number] = [
    NaN,
    NaN,
    NaN,
    NaN,
    NaN,
  ];
  let valid = true;
  sanitizeHtml(value.widget, {
    allowedTags: [],
    allowedAttributes: {},
    textFilter: () => "",
    onOpenTag(tag, attributes) {
      if (tag !== "div" || !attributes.class || !valid) return;
      let classes = attributes.class.split(/\s+/);
      if (classes.includes("jdgm-rev-widg")) {
        if (!Number.isNaN(total)) valid = false;
        total = readCount(attributes["data-number-of-reviews"]);
        let rating = attributes["data-average-rating"];
        average = /^\d(?:\.\d+)?$/.test(rating) ? Number(rating) : NaN;
        if (!Number.isSafeInteger(total) || !Number.isFinite(average)) {
          valid = false;
        }
      } else if (
        classes.includes("jdgm-histogram__row") &&
        !classes.includes("jdgm-histogram__clear-filter")
      ) {
        let rating = attributes["data-rating"];
        if (!/^[1-5]$/.test(rating)) {
          valid = false;
          return;
        }
        let index = 5 - Number(rating);
        let count = readCount(attributes["data-frequency"]);
        if (!Number.isNaN(counts[index]) || !Number.isSafeInteger(count)) {
          valid = false;
        }
        counts[index] = count;
      } else if (classes.includes("jdgm-paginate")) {
        if (!Number.isNaN(perPage)) valid = false;
        perPage = readCount(attributes["data-per-page"]);
        if (perPage !== REVIEW_PAGE_SIZE) valid = false;
      } else if (classes.includes("jdgm-rev")) {
        let id = attributes["data-review-id"];
        if (
          !REVIEW_ID.test(id) ||
          ids.length === REVIEW_PAGE_SIZE ||
          ids.includes(id)
        ) {
          valid = false;
        } else {
          ids.push(id);
        }
      }
    },
  });

  if (
    !valid ||
    perPage !== REVIEW_PAGE_SIZE ||
    counts.reduce((sum, count) => sum + count, 0) !== total ||
    (total === 0
      ? average !== 0 || ids.length !== 0
      : average < 1 || average > 5)
  ) {
    return null;
  }
  return { summary: { average, total, counts }, ids };
}

function readCount(value: string): number {
  return /^(0|[1-9]\d*)$/.test(value) ? Number(value) : NaN;
}

function readRow(value: unknown, externalId: string): ReviewRow | null {
  if (
    typeof value !== "object" ||
    value === null ||
    ("product_external_id" in value &&
      !matchesProduct(value.product_external_id, externalId)) ||
    ("hidden" in value && value.hidden !== false) ||
    ("published" in value && value.published !== true) ||
    !("uuid" in value) ||
    typeof value.uuid !== "string" ||
    !REVIEW_ID.test(value.uuid) ||
    !("rating" in value) ||
    typeof value.rating !== "number" ||
    !Number.isInteger(value.rating) ||
    value.rating < 1 ||
    value.rating > 5 ||
    !("reviewer_name" in value) ||
    typeof value.reviewer_name !== "string" ||
    !("body" in value) ||
    typeof value.body !== "string" ||
    !("created_at" in value) ||
    typeof value.created_at !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value.created_at)
  ) {
    return null;
  }
  let date = new Date(value.created_at);
  if (!Number.isFinite(date.getTime())) return null;
  let createdAt = date.toISOString();
  if (
    createdAt.replace(".000Z", "Z") !== value.created_at.replace(".000Z", "Z")
  ) {
    return null;
  }
  let name = plainText(value.reviewer_name);
  return {
    id: value.uuid,
    name: /[^\s@]+@[^\s@]+\.[^\s@]+/.test(name) ? "" : name,
    rating: value.rating,
    body: plainText(value.body),
    createdAt,
  };
}

function plainText(value: string): string {
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} })
    .replace(/&(?:amp|lt|gt);/g, (entity) => {
      return TEXT_ENTITIES[entity as keyof typeof TEXT_ENTITIES];
    })
    .trim();
}
