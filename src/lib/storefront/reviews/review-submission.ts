import "server-only";

import { validEmail } from "@/lib/contact/fields";
import type { ReviewField } from "./product-reviews-types";

const REVIEW_URL = "https://api.judge.me/api/v1/reviews";
const REVIEW_TIMEOUT_MS = 5000;

export type ReviewValues = {
  rating: number;
  name: string;
  email: string;
  body: string;
};

type ValidationResult =
  | { status: "valid"; values: ReviewValues }
  | { status: "invalid"; fields: ReviewField[] };

type SendReviewResult = { status: "accepted" | "failed" | "uncertain" };

type SendReviewOptions = {
  shopDomain: string;
  productId: string;
  values: ReviewValues;
  fetcher?: typeof fetch;
};

export function validateReview(form: FormData): ValidationResult {
  let rawRating = reviewField(form, "rating");
  let name = reviewField(form, "name");
  let email = reviewField(form, "email").toLowerCase();
  let body = reviewField(form, "body");
  let fields: ReviewField[] = [];

  if (!/^[1-5]$/.test(rawRating)) fields.push("rating");
  if (!name || name.length > 100) fields.push("name");
  if (email.length > 254 || !validEmail(email)) fields.push("email");
  if (!body || body.length > 5000) fields.push("body");

  return fields.length
    ? { status: "invalid", fields }
    : {
        status: "valid",
        values: { rating: Number(rawRating), name, email, body },
      };
}

function reviewField(form: FormData, field: ReviewField): string {
  let [value, extra] = form.getAll(field);
  return typeof value === "string" && extra === undefined ? value.trim() : "";
}

export async function sendReview({
  shopDomain,
  productId,
  values,
  fetcher = fetch,
}: SendReviewOptions): Promise<SendReviewResult> {
  let id = Number(
    /^gid:\/\/shopify\/Product\/([1-9]\d*)$/.exec(productId)?.[1],
  );
  if (
    !/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(shopDomain) ||
    !Number.isSafeInteger(id)
  ) {
    return { status: "failed" };
  }

  try {
    let response = await fetcher(REVIEW_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(REVIEW_TIMEOUT_MS),
      body: JSON.stringify({
        shop_domain: shopDomain,
        platform: "shopify",
        id,
        rating: values.rating,
        name: values.name,
        email: values.email,
        body: values.body,
        reviewer_name_format: "last_initial",
      }),
    });
    // OpenAPI documents only HTTP 200 and explicitly says disabled web reviews
    // create nothing; neither official widget script checks a positive marker.
    // A 2xx (including arbitrary JSON) therefore cannot confirm acceptance.
    await response.body?.cancel();
    return response.status >= 400 &&
      response.status < 500 &&
      response.status !== 408
      ? { status: "failed" }
      : { status: "uncertain" };
  } catch {
    // A transport failure may occur after Judge.me receives the request.
    return { status: "uncertain" };
  }
}
