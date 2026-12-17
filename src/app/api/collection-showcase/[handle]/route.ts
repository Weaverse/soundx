import { selectedMarketParams } from "@/lib/storefront/market-selection";
import {
  parseShowcaseCursor,
  readShowcaseNextPage,
} from "@/lib/storefront/shopify/collection-showcase";
import { readStorefrontLocale } from "@/lib/storefront/shopify/localization";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ handle: string }> },
) {
  let { handle } = await params;
  let query = new URL(request.url).searchParams;
  let cursor = parseShowcaseCursor(query.get("after") ?? "");
  let market = selectedMarketParams(query);
  if (
    !/^[a-z0-9][a-z0-9-]{0,254}$/.test(handle) ||
    query.size !== market.size + 1 ||
    market.size === 1 ||
    !cursor
  ) {
    return new Response(null, { status: 400 });
  }

  try {
    let locale = await readStorefrontLocale(market);
    if (
      market.size &&
      (!locale ||
        locale.country !== market.get("country") ||
        locale.language !== market.get("language"))
    ) {
      return new Response(null, { status: 400 });
    }
    let result = await readShowcaseNextPage(handle, cursor, locale);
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
