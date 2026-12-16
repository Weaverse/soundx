import "server-only";

import { createShopifyRequestContext } from "@shopify/hydrogen";
import { createCustomerAccountClient } from "@shopify/hydrogen/customer-account";
import { getCustomerSession } from "./customer-account";
import { createReadonlyCustomerSessionManager } from "./customer-account-session";
import { readCustomerAccountConfig, SHOPIFY_READ_LOCALE } from "./env";

export async function readAccountAccess(cookieHeader: string | null) {
  let config = readCustomerAccountConfig();
  let customerSession = getCustomerSession();
  if (!config || !customerSession) return { state: "unavailable" } as const;

  let origin = new URL(config.storefrontOrigin).origin;
  if (!origin.startsWith("https://")) return { state: "unavailable" } as const;
  let requestContext = createShopifyRequestContext({
    request: new Request(new URL("/account", origin)),
    i18n: SHOPIFY_READ_LOCALE,
  });
  let manager = await createReadonlyCustomerSessionManager({
    cookieHeader,
    sessionSecret: config.sessionSecret,
  });
  let accessToken = await customerSession.getAccessToken(
    manager,
    requestContext,
  );
  if (!accessToken) {
    let signedIn = await customerSession.isLoggedIn(manager, requestContext);
    return { state: signedIn ? "refreshable" : "signed-out" } as const;
  }

  return {
    state: "signed-in",
    origin,
    accessToken,
    client: createCustomerAccountClient({
      shopId: config.shopId,
      requestContext,
    }),
  } as const;
}

export type SignedInAccount = Extract<
  Awaited<ReturnType<typeof readAccountAccess>>,
  { state: "signed-in" }
>;
