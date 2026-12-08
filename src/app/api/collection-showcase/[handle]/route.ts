import {
  parseShowcaseCursor,
  readShowcaseNextPage,
} from "@/lib/storefront/shopify/collection-showcase";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ handle: string }> },
) {
  let { handle } = await params;
  let query = new URL(request.url).searchParams;
  let cursor = parseShowcaseCursor(query.get("after") ?? "");
  if (
    !/^[a-z0-9][a-z0-9-]{0,254}$/.test(handle) ||
    query.size !== 1 ||
    !cursor
  ) {
    return new Response(null, { status: 400 });
  }

  try {
    let result = await readShowcaseNextPage(handle, cursor);
    if (result.status !== "ready") {
      return new Response(null, {
        status: result.status === "missing" ? 404 : 409,
      });
    }
    return Response.json(result.slice, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
