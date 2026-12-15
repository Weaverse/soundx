import { readMoreArticles } from "@/lib/storefront/shopify/blog";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ blogHandle: string }> },
) {
  let { blogHandle } = await params;
  let query = new URL(request.url).searchParams;
  let after = query.get("after");
  if (
    !/^[\p{L}\p{N}_-]{1,255}$/u.test(blogHandle) ||
    query.size !== 1 ||
    !after?.trim() ||
    after.length > 2048 ||
    /\p{Cc}/u.test(after)
  ) {
    return new Response(null, { status: 400 });
  }
  try {
    let batch = await readMoreArticles(blogHandle, after, request);
    if (!batch) return new Response(null, { status: 404 });
    return Response.json(batch, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
