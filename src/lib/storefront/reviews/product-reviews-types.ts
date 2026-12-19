export const REVIEW_PAGE_SIZE = 5;
export const REVIEW_PAGE_PARAM = "reviews_page";

export function readReviewPage(params: URLSearchParams) {
  let input = params.get(REVIEW_PAGE_PARAM) ?? "";
  let page = /^[1-9]\d*$/.test(input) ? Number(input) : 1;
  return Number.isSafeInteger(page) ? page : 1;
}

export type ReviewRow = {
  id: string;
  name: string;
  rating: number;
  body: string;
  createdAt: string;
};

export type ReviewSummary = {
  average: number;
  total: number;
  counts: readonly [number, number, number, number, number];
};

export type ProductReviewsResult =
  | {
      status: "ready";
      summary: ReviewSummary;
      reviews: ReviewRow[];
      page: number;
      totalPages: number;
    }
  | { status: "unconfigured" | "unavailable" };

export type ProductReviewsContext = {
  result: ProductReviewsResult;
  canSubmit: boolean;
  configured?: boolean;
  preview: boolean;
  handle: string;
};

export type ReviewField = "rating" | "name" | "email" | "body";

export type ReviewSubmissionResult =
  | { status: "invalid"; fields: ReviewField[] }
  | {
      status:
        | "accepted"
        | "preview"
        | "unavailable"
        | "failed"
        | "uncertain"
        | "limited";
    };
