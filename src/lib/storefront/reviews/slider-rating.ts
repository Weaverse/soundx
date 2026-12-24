import "server-only";

import { readJudgeMeAggregate } from "./judge-me";

export async function readSliderRating(
  product: { id: string; ratingCount?: { value: string } | null },
  shopifyRating: { value: number; count: number } | undefined,
) {
  if (product.ratingCount?.value === "0") return { value: 0, count: 0 };
  return shopifyRating ?? readJudgeMeAggregate(product.id);
}
