import "server-only";

import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { isDeploymentPreview } from "@/lib/storefront/indexing";
import { readProductReviews } from "@/lib/storefront/reviews/product-review-widget";
import {
  type ProductReviewsContext,
  type ProductReviewsResult,
  readReviewPage,
  REVIEW_PAGE_SIZE,
} from "@/lib/storefront/reviews/product-reviews-types";
import { CUSTOMER_REVIEWS_TYPE } from "@/sections/customer-reviews/schema";
import { hasVisibleSection } from "./section-visibility";

const STUDIO_REVIEWS = [
  [
    "Alex M.",
    "The sound is clear without being harsh. I can listen for hours without getting tired of it.",
  ],
  [
    "Jamie R.",
    "Setup only took a few minutes and it remembers my device every time.",
  ],
  [
    "Morgan K.",
    "The finish looks even better in person. It feels well built and fits nicely into my setup.",
  ],
  [
    "Jordan T.",
    "I use it for work during the day and music in the evening. The controls are easy to reach.",
  ],
  [
    "Casey P.",
    "I’d have liked a longer cable, but the sound has been consistently good.",
  ],
  [
    "Drew S.",
    "Everything arrived packaged well, and the instructions were straightforward.",
  ],
  ["Sam B.", "The bass stays controlled even when I turn it up."],
  ["Avery L.", "It was a real improvement over my previous setup."],
  ["Quinn D.", "I can pick out details I never noticed on the old one."],
  ["Taylor J.", "The buttons feel solid. Switching sources takes no effort."],
  ["Robin A.", "This was a gift, and they’ve used it every day since."],
  [
    "Blair C.",
    "I had to adjust the placement before it sounded right in my room.",
  ],
  ["Reese N.", "It took me a while to set up, but it’s been reliable since."],
  ["Cameron E.", "It started cutting out after a day, so I returned it."],
  ["Jess F.", "I like that it sounds good at a low volume too."],
] as const;

function previewReviews(requestedPage: number): ProductReviewsResult {
  let totalPages = Math.ceil(STUDIO_REVIEWS.length / REVIEW_PAGE_SIZE);
  let page = Math.min(requestedPage, totalPages);
  let start = (page - 1) * REVIEW_PAGE_SIZE;
  return {
    status: "ready",
    summary: {
      average: 4.5,
      total: STUDIO_REVIEWS.length,
      counts: [11, 3, 0, 0, 1],
    },
    page,
    totalPages,
    reviews: STUDIO_REVIEWS.slice(start, start + REVIEW_PAGE_SIZE).map(
      ([name, body], offset) => {
        let index = start + offset;
        return {
          id: `studio-review-${index + 1}`,
          name,
          body,
          rating: index === 13 ? 1 : [4, 11, 12].includes(index) ? 4 : 5,
          createdAt: new Date(Date.UTC(2025, 9, 28 - index, 7)).toISOString(),
        };
      },
    ),
  };
}

export function canSendProductReviews() {
  return (
    !isDeploymentPreview() &&
    process.env.JUDGEME_WEB_REVIEWS_ENABLED === "true" &&
    Boolean(process.env.JUDGEME_PUBLIC_API_TOKEN?.trim())
  );
}

export async function loadProductReviewsData(
  product: { id: string; handle: string },
  { configs, page }: WeaverseNextLoaderData,
  params: URLSearchParams,
): Promise<ProductReviewsContext | undefined> {
  let preview =
    configs?.isDesignMode === true ||
    configs?.isPreviewMode === true ||
    configs?.isRevisionPreview === true;
  if (
    !preview &&
    !hasVisibleSection(page, CUSTOMER_REVIEWS_TYPE, {
      respectDeleted: true,
      respectEmptyChildren: true,
    })
  )
    return undefined;

  let requestedPage = readReviewPage(params);
  let configured = Boolean(process.env.JUDGEME_PUBLIC_API_TOKEN?.trim());

  return {
    handle: product.handle,
    preview,
    configured,
    canSubmit: preview || canSendProductReviews(),
    result: preview
      ? previewReviews(requestedPage)
      : await readProductReviews(product.id, requestedPage),
  };
}
