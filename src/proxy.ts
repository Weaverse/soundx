import { createStorefrontClient, handleShopifyRoutes } from "@shopify/hydrogen";
import { type NextRequest, NextResponse } from "next/server";

import { CART_GIFT_CARDS_PATH } from "@/lib/storefront/cart-paths";
import { CART_HANDLERS } from "@/lib/storefront/shopify/cart";
import { CART_GIFT_CARD_HANDLERS } from "@/lib/storefront/shopify/cart-gift-cards";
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
  let cartRequest = pathname === "/api/cart";
  let giftCardRequest = pathname === CART_GIFT_CARDS_PATH;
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
    if (giftCardRequest) {
      return Response.json(
        {
          error: {
            code: "unavailable",
            message: "Gift card updates are unavailable.",
          },
        },
        { status: 503, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (cartRequest) {
      return Response.json(
        { error: { message: "Cart is unavailable." } },
        { status: 503, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    return pathname === "/api/predictive-search" && request.method === "GET"
      ? Response.json(
          { error: { message: "Predictive search is unavailable." } },
          { status: 503, headers: { "Cache-Control": "no-store" } },
        )
      : nextResponse();
  }

  let client =
    cartRequest || giftCardRequest
      ? createStorefrontClient({
          type: "public",
          requestContext: storefrontClient.requestContext,
          config: {
            ...readShopifyPublicConfig(),
            ...(giftCardRequest && {
              fetch: (...[input, init]: Parameters<typeof fetch>) =>
                fetch(input, { ...init, cache: "no-store" }),
            }),
          },
        })
      : storefrontClient;

  let shopifyResponse = handleShopifyRoutes({
    request,
    requestContext: client.requestContext,
    storefrontClient: client,
    routeTemplates: SHOPIFY_ROUTE_TEMPLATES,
    handlers: [
      PREDICTIVE_SEARCH_HANDLERS,
      CART_HANDLERS,
      CART_GIFT_CARD_HANDLERS,
    ],
  });

  return shopifyResponse ?? nextResponse();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|_next/data).*)"],
};
