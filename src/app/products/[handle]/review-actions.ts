"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { isStudioRequest } from "@/lib/storefront/indexing";
import type { ReviewSubmissionResult } from "@/lib/storefront/reviews/product-reviews-types";
import { readReviewProductId } from "@/lib/storefront/reviews/review-product";
import {
  sendReview,
  validateReview,
} from "@/lib/storefront/reviews/review-submission";
import { readShopifyEnv } from "@/lib/storefront/shopify/env";
import { canSendProductReviews } from "@/lib/weaverse/product-reviews-data";
import { STUDIO_QUERY_HEADER } from "@/lib/weaverse/studio-params";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_SENDERS = 4096;
const MAX_ATTEMPTS = 3;
// Process-local: throttle clicks and retries, without retaining form PII or assuming shared state across replicas.
const SENDERS = new Map<
  string,
  { expiresAt: number; attempts: number; seen: Set<string> }
>();

function digest(values: readonly unknown[]) {
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}

function reserve(sender: string, submission: string) {
  let now = Date.now();
  let bucket = SENDERS.get(sender);
  if (!bucket || bucket.expiresAt <= now) {
    if (SENDERS.size >= MAX_SENDERS) {
      for (let [key, value] of SENDERS) {
        if (value.expiresAt <= now) SENDERS.delete(key);
      }
      if (SENDERS.size >= MAX_SENDERS) return;
    }
    bucket = { expiresAt: now + WINDOW_MS, attempts: 0, seen: new Set() };
    SENDERS.set(sender, bucket);
  }
  if (bucket.attempts >= MAX_ATTEMPTS || bucket.seen.has(submission)) return;
  bucket.attempts++;
  bucket.seen.add(submission);
  return bucket.seen;
}

export async function submitProductReview(
  handle: string,
  preview: boolean,
  form: FormData,
): Promise<ReviewSubmissionResult> {
  if (
    typeof handle !== "string" ||
    !/^[a-z0-9][a-z0-9-]{0,254}$/.test(handle) ||
    !(form instanceof FormData)
  ) {
    return { status: "failed" };
  }

  let request = await headers();
  let origin = request.get("origin");
  let referer = request.get("referer");
  let host = request.get("x-forwarded-host") ?? request.get("host");
  let protocol = request.get("x-forwarded-proto");
  if (!origin || !referer || !URL.canParse(origin) || !URL.canParse(referer))
    return { status: "failed" };
  let site = new URL(origin);
  let page = new URL(referer);
  if (
    !["https:", "http:"].includes(site.protocol) ||
    site.host !== host ||
    (protocol && site.protocol !== `${protocol}:`) ||
    page.origin !== site.origin ||
    page.pathname !== `/products/${handle}` ||
    form.get("website")
  )
    return { status: "failed" };

  let validated = validateReview(form);
  if (validated.status === "invalid") return validated;
  if (
    preview === true ||
    request.get(STUDIO_QUERY_HEADER) ||
    isStudioRequest(page.searchParams)
  ) {
    return { status: "preview" };
  }
  if (!canSendProductReviews()) return { status: "unavailable" };

  let { values } = validated;
  try {
    let { storeDomain } = readShopifyEnv();
    let sender = digest([storeDomain, values.email.toLowerCase()]);
    let submission = digest([handle, values.rating, values.name, values.body]);
    let seen = reserve(sender, submission);
    if (!seen) return { status: "limited" };

    try {
      let productId = await readReviewProductId(
        handle,
        page.searchParams,
      ).catch(() => null);
      if (!productId) {
        seen.delete(submission);
        return { status: "unavailable" };
      }
      let result = await sendReview({
        shopDomain: storeDomain,
        productId,
        values,
      });
      if (result.status === "failed") seen.delete(submission);
      return result;
    } catch {
      // The request may have reached Judge.me. Keep the reservation until it expires.
      return { status: "uncertain" };
    }
  } catch {
    return { status: "unavailable" };
  }
}
