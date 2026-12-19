import {
  createShopifyRequestContext,
  createStorefrontClient,
  handleShopifyRedirects,
  handleShopifyRoutes,
} from "@shopify/hydrogen";
import { type NextRequest, NextResponse } from "next/server";

import { CART_GIFT_CARDS_PATH } from "@/lib/storefront/cart-paths";
import {
  isDeploymentPreview,
  isStudioRequest,
} from "@/lib/storefront/indexing";
import {
  CART_HANDLERS,
  cartCreationMarket,
  readCart,
} from "@/lib/storefront/shopify/cart";
import { CART_GIFT_CARD_HANDLERS } from "@/lib/storefront/shopify/cart-gift-cards";
import { createShopifyReadClient } from "@/lib/storefront/shopify/client";
import { handleOrderRoute } from "@/lib/storefront/shopify/customer-account-order-route";
import {
  ACCOUNT_CACHE_CONTROL,
  ACCOUNT_PATH,
  ACCOUNT_PROTOCOL_METHODS,
  handleCustomerAccountRoute,
} from "@/lib/storefront/shopify/customer-account-routes";
import {
  readShopifyPublicConfig,
  SHOPIFY_READ_LOCALE,
} from "@/lib/storefront/shopify/env";
import {
  readStorefrontLocale,
  readStorefrontLocalization,
} from "@/lib/storefront/shopify/localization";
import { tryParseUrl } from "@/lib/url";
import {
  isDocumentRequest,
  NOT_FOUND_URL_HEADER,
} from "@/lib/storefront/shopify/not-found";
import { PREDICTIVE_SEARCH_HANDLERS } from "@/lib/storefront/shopify/predictive-search";
import { SHOPIFY_ROUTE_TEMPLATES } from "@/lib/storefront/shopify/route-templates";
import {
  isStudioCanvasPath,
  STUDIO_PATH_HEADER,
  STUDIO_QUERY_HEADER,
  studioParams,
} from "@/lib/weaverse/studio-params";

export async function proxy(request: NextRequest) {
  let { pathname, searchParams } = request.nextUrl;
  let order = /^\/account\/orders\/([^/]+)\/?$/.exec(pathname);
  if (order) return handleOrderRoute(request, order[1]);
  let accountMethod = ACCOUNT_PROTOCOL_METHODS.get(pathname);
  if (
    (pathname === ACCOUNT_PATH || accountMethod) &&
    studioParams(searchParams).length &&
    (pathname !== ACCOUNT_PATH || request.method === "POST")
  ) {
    return new Response(null, {
      status: 403,
      headers: {
        "Cache-Control": ACCOUNT_CACHE_CONTROL,
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }
  if (accountMethod) return handleCustomerAccountRoute(request, accountMethod);

  let cartRequest = pathname === "/api/cart";
  let giftCardRequest = pathname === CART_GIFT_CARDS_PATH;
  let read = request.method === "GET" || request.method === "HEAD";
  let nextResponse = (
    headers = createShopifyRequestContext({
      request,
      i18n: SHOPIFY_READ_LOCALE,
    }).getForwardedRequestHeaders(),
  ) => {
    let canvas =
      (request.method === "GET" && isStudioCanvasPath(pathname)) ||
      (request.method === "POST" && pathname === "/contact");
    headers.delete(NOT_FOUND_URL_HEADER);
    if (read && !/^\/(api|_next)(\/|$)/.test(pathname)) {
      headers.set(NOT_FOUND_URL_HEADER, request.url);
    }
    headers.delete(STUDIO_PATH_HEADER);
    headers.delete(STUDIO_QUERY_HEADER);
    if (canvas) {
      headers.set(STUDIO_PATH_HEADER, pathname);
      headers.set(
        STUDIO_QUERY_HEADER,
        new URLSearchParams(studioParams(searchParams)).toString(),
      );
    }
    let response = NextResponse.next({ request: { headers } });
    let preview = isDeploymentPreview() || isStudioRequest(searchParams);
    if (preview || pathname === "/cart" || pathname === ACCOUNT_PATH) {
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
    } else if (pathname === "/search") {
      response.headers.set("X-Robots-Tag", "noindex");
    }
    if (preview) response.headers.set("Cache-Control", "private, no-store");
    return response;
  };
  if (
    pathname === "/search" ||
    pathname === "/about" ||
    pathname === "/contact"
  )
    return nextResponse();
  if (pathname === ACCOUNT_PATH) {
    let response = nextResponse();
    response.headers.set("Cache-Control", ACCOUNT_CACHE_CONTROL);
    return response;
  }

  let predictiveRequest = pathname === "/api/predictive-search" && read;
  let localeParams = searchParams;
  if (cartRequest || giftCardRequest) {
    let referrer = tryParseUrl(request.headers.get("referer") ?? "");
    let host = request.headers.get("host");
    if (
      referrer &&
      (referrer.origin === request.nextUrl.origin ||
        referrer.origin === `${request.nextUrl.protocol}//${host}`)
    )
      localeParams = referrer.searchParams;
  }
  let storefrontClient: ReturnType<typeof createShopifyReadClient>;
  try {
    let locale =
      cartRequest || giftCardRequest || predictiveRequest
        ? await readStorefrontLocale(localeParams, readStorefrontLocalization)
        : undefined;
    if (cartRequest && request.method === "GET") {
      let cart = await readCart(request.headers, locale);
      return Response.json(
        { cart },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    storefrontClient = createShopifyReadClient(request, locale);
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
    storefrontClient:
      cartRequest && client.type === "public"
        ? cartCreationMarket(client, client.locale.country)
        : client,
    routeTemplates: SHOPIFY_ROUTE_TEMPLATES,
    handlers: [
      PREDICTIVE_SEARCH_HANDLERS,
      CART_HANDLERS,
      CART_GIFT_CARD_HANDLERS,
    ],
  });

  if (shopifyResponse) return shopifyResponse;

  // Hydrogen resolves this reserved path locally, before any URL lookup.
  if (pathname === "/admin" && read && isDocumentRequest(request.headers)) {
    return handleShopifyRedirects({
      request,
      storefrontClient,
      routeTemplates: SHOPIFY_ROUTE_TEMPLATES,
    }).then((response) => response ?? nextResponse());
  }
  return nextResponse(
    storefrontClient.requestContext.getForwardedRequestHeaders(),
  );
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|_next/data).*)"],
};
