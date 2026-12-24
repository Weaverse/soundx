import "server-only";

import { cache } from "react";
import { readShopifyEnv } from "../shopify/env";

const PREVIEW_BADGE_URL = "https://api.judge.me/api/v1/widgets/preview_badge";
const REVIEW_REVALIDATE_SECONDS = 300;
const REVIEW_REQUEST_TIMEOUT_MS = 1500;

export const readJudgeMeAggregate = cache(async (productId: string) => {
  let token = process.env.JUDGEME_PUBLIC_API_TOKEN?.trim();
  let externalId = /^gid:\/\/shopify\/Product\/(\d+)$/.exec(productId)?.[1];
  if (!token || !externalId) return undefined;

  try {
    let url = new URL(PREVIEW_BADGE_URL);
    url.searchParams.set("shop_domain", readShopifyEnv().storeDomain);
    url.searchParams.set("external_id", externalId);
    let response = await fetch(url, {
      headers: { "X-Api-Token": token, Accept: "application/json" },
      next: { revalidate: REVIEW_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(REVIEW_REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) return undefined;

    let data: { badge?: unknown } | null = await response.json();
    if (typeof data?.badge !== "string") return undefined;

    let value = Number(
      /\bdata-average-rating\s*=\s*["'](\d+(?:\.\d+)?)["']/i.exec(
        data.badge,
      )?.[1],
    );
    let count = Number(
      /\bdata-number-of-reviews\s*=\s*["'](\d+)["']/i.exec(data.badge)?.[1],
    );
    if (count === 0 && value === 0) return { value, count };
    if (
      !Number.isFinite(value) ||
      value < 1 ||
      value > 5 ||
      !Number.isSafeInteger(count) ||
      count <= 0
    ) {
      return undefined;
    }

    return { value, count };
  } catch {
    // Review service failures should leave the product card available.
    return undefined;
  }
});

export async function readJudgeMeRating(productId: string) {
  let rating = await readJudgeMeAggregate(productId);
  return rating?.count ? rating : undefined;
}
