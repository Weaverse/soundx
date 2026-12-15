import "server-only";

import { handleShopifyRoutes } from "@shopify/hydrogen";
import {
  CUSTOMER_ACCOUNT_AUTHORIZE_PATH,
  CUSTOMER_ACCOUNT_LOGIN_PATH,
  CUSTOMER_ACCOUNT_LOGOUT_PATH,
  CUSTOMER_ACCOUNT_REFRESH_PATH,
  createCustomerAccountServerHandlers,
} from "@shopify/hydrogen/customer-account";

import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { createShopifyReadClient } from "./client";
import { getCustomerSession } from "./customer-account";
import { createCustomerSessionManager } from "./customer-account-session";
import { readCustomerAccountConfig } from "./env";

export const ACCOUNT_PATH = "/account";
export const ACCOUNT_PROTOCOL_METHODS = new Map<string, string>([
  [CUSTOMER_ACCOUNT_LOGIN_PATH, "GET"],
  [CUSTOMER_ACCOUNT_AUTHORIZE_PATH, "GET"],
  [CUSTOMER_ACCOUNT_REFRESH_PATH, "GET"],
  [CUSTOMER_ACCOUNT_LOGOUT_PATH, "POST"],
]);
export const ACCOUNT_CACHE_CONTROL = "private, no-store";

export async function handleCustomerAccountRoute(
  request: Request,
  allowedMethod: string,
) {
  if (request.method !== allowedMethod) {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: allowedMethod, "Cache-Control": ACCOUNT_CACHE_CONTROL },
    });
  }

  try {
    let config = readCustomerAccountConfig();
    let customerSession = getCustomerSession();
    if (!config || !customerSession) {
      return new Response(STATIC_CONTENT.account.unavailable, {
        status: 404,
        headers: { "Cache-Control": ACCOUNT_CACHE_CONTROL },
      });
    }

    let storefrontOrigin = new URL(config.storefrontOrigin).origin;
    let incoming = new URL(request.url);
    // Hydrogen resolves relative redirect paths against the handler request.
    // Keep the configured origin and the browser's original headers.
    let canonicalUrl = new URL(storefrontOrigin);
    canonicalUrl.pathname = incoming.pathname;
    canonicalUrl.search = incoming.search;
    let canonicalRequest = new Request(canonicalUrl, request);
    let storefrontClient = createShopifyReadClient(canonicalRequest);
    let sessionManager = await createCustomerSessionManager({
      cookieHeader: canonicalRequest.headers.get("cookie"),
      sessionSecret: config.sessionSecret,
      storefrontOrigin,
    });
    let handlers = createCustomerAccountServerHandlers({
      customerSession,
      origin: storefrontOrigin,
      defaultPostLoginRedirectPathname: ACCOUNT_PATH,
      loginFailedRedirectPath: `${ACCOUNT_PATH}?login=failed`,
      postLogoutRedirectUri: storefrontOrigin,
    });

    let response = await handleShopifyRoutes({
      request: canonicalRequest,
      requestContext: storefrontClient.requestContext,
      storefrontClient,
      sessionManager,
      handlers: [handlers],
    });
    if (response) return response;
  } catch {
    // Keep internal configuration and session errors out of public responses.
  }

  return new Response(STATIC_CONTENT.account.unavailable, {
    status: 503,
    headers: { "Cache-Control": ACCOUNT_CACHE_CONTROL },
  });
}
