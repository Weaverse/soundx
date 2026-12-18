import { isStudioRequest } from "@/lib/storefront/indexing";
import { applyCartMarket } from "@/lib/storefront/shopify/cart";
import {
  marketApplyHref,
  marketReturnUrl,
  type MarketApplyResponse,
} from "@/lib/storefront/market-selection";
import {
  appliedStorefrontMarket,
  readCachedStorefrontLocalization,
  readStorefrontLocalization,
  resolveStorefrontLocale,
} from "@/lib/storefront/shopify/localization";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  try {
    let { searchParams } = new URL(request.url);
    let localization = await readCachedStorefrontLocalization();
    return Response.json(appliedStorefrontMarket(localization, searchParams), {
      headers: NO_STORE,
    });
  } catch {
    return new Response(null, { status: 503, headers: NO_STORE });
  }
}

export async function POST(request: Request) {
  let { origin: requestOrigin, protocol } = new URL(request.url);
  let origin = request.headers.get("origin");
  let host = request.headers.get("host");
  let fetchSite = request.headers.get("sec-fetch-site");
  if (
    !origin ||
    (fetchSite && fetchSite !== "same-origin") ||
    (origin !== requestOrigin && origin !== `${protocol}//${host}`)
  )
    return new Response(null, { status: 403, headers: NO_STORE });

  let body: unknown = await request.json().catch(() => null);
  if (
    typeof body !== "object" ||
    body === null ||
    !("href" in body) ||
    !("country" in body) ||
    !("language" in body) ||
    typeof body.href !== "string" ||
    typeof body.country !== "string" ||
    typeof body.language !== "string"
  )
    return new Response(null, { status: 400, headers: NO_STORE });

  let url = marketReturnUrl(body.href, origin);
  if (!url) return new Response(null, { status: 400, headers: NO_STORE });

  try {
    let localization = await readStorefrontLocalization();
    let next = resolveStorefrontLocale(localization, {
      country: body.country,
      language: body.language,
    });
    if (next.country !== body.country || next.language !== body.language)
      return new Response(null, { status: 422, headers: NO_STORE });
    let current = appliedStorefrontMarket(localization, url.searchParams);
    let cartAdjustments = isStudioRequest(url.searchParams)
      ? []
      : await applyCartMarket(request.headers, next, current);
    if (!cartAdjustments)
      return new Response(null, { status: 409, headers: NO_STORE });
    return Response.json(
      {
        href: marketApplyHref(url, current, next),
        cartAdjustments,
      } satisfies MarketApplyResponse,
      {
        headers: NO_STORE,
      },
    );
  } catch {
    return new Response(null, { status: 503, headers: NO_STORE });
  }
}
