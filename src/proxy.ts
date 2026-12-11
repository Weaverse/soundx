import { createStorefrontClient, handleShopifyRoutes } from "@shopify/hydrogen";
import { type NextRequest, NextResponse } from "next/server";

import { CART_HANDLERS } from "@/lib/storefront/shopify/cart";
import { createShopifyReadClient } from "@/lib/storefront/shopify/client";
import { readShopifyPublicConfig } from "@/lib/storefront/shopify/env";
import { PREDICTIVE_SEARCH_HANDLERS } from "@/lib/storefront/shopify/predictive-search";
import { SHOPIFY_ROUTE_TEMPLATES } from "@/lib/storefront/shopify/route-templates";
import {
  isStudioCanvasPath,
  STUDIO_PATH_HEADER,
  STUDIO_QUERY_HEADER,
  studioParams,
} from "@/lib/weaverse/studio-params";

export function proxy(request: NextRequest) {
  let { pathname, searchParams } = request.nextUrl;
  let nextResponse = () => {
    let canvas = isStudioCanvasPath(pathname);
    if (
      !canvas &&
      !request.headers.has(STUDIO_PATH_HEADER) &&
      !request.headers.has(STUDIO_QUERY_HEADER)
    )
      return NextResponse.next();

    let headers = new Headers(request.headers);
    headers.delete(STUDIO_PATH_HEADER);
    headers.delete(STUDIO_QUERY_HEADER);
    if (canvas) {
      headers.set(STUDIO_PATH_HEADER, pathname);
      headers.set(
        STUDIO_QUERY_HEADER,
        new URLSearchParams(studioParams(searchParams)).toString(),
      );
    }
    return NextResponse.next({ request: { headers } });
  };
  if (pathname === "/search") return nextResponse();

  let storefrontClient: ReturnType<typeof createShopifyReadClient>;
  try {
    storefrontClient = createShopifyReadClient(request);
  } catch {
    return pathname === "/api/predictive-search" && request.method === "GET"
      ? Response.json(
          { error: { message: "Predictive search is unavailable." } },
          { status: 503, headers: { "Cache-Control": "no-store" } },
        )
      : nextResponse();
  }

  let client =
    pathname === "/api/cart"
      ? createStorefrontClient({
          type: "public",
          requestContext: storefrontClient.requestContext,
          config: readShopifyPublicConfig(),
        })
      : storefrontClient;

  let shopifyResponse = handleShopifyRoutes({
    request,
    requestContext: client.requestContext,
    storefrontClient: client,
    routeTemplates: SHOPIFY_ROUTE_TEMPLATES,
    handlers: [PREDICTIVE_SEARCH_HANDLERS, CART_HANDLERS],
  });

  return shopifyResponse ?? nextResponse();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|_next/data).*)"],
};
