import { readProductReviews } from "@/lib/storefront/reviews/product-review-widget";
import { readReviewPage } from "@/lib/storefront/reviews/product-reviews-types";
import { readReviewProductId } from "@/lib/storefront/reviews/review-product";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ handle: string }> },
) {
  let { handle } = await params;
  let query = new URL(request.url).searchParams;
  let headers = { "Cache-Control": "no-store" };
  if (!/^[a-z0-9][a-z0-9-]{0,254}$/.test(handle)) {
    return new Response(null, { status: 400, headers });
  }
  try {
    let id = await readReviewProductId(handle, query);
    if (!id) return new Response(null, { status: 404, headers });
    let reviews = await readProductReviews(id, readReviewPage(query));
    return reviews.status === "ready"
      ? Response.json(reviews, { headers })
      : new Response(null, { status: 503, headers });
  } catch {
    return new Response(null, { status: 502, headers });
  }
}
