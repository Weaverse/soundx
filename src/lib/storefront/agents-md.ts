import "server-only";

import { serveAgentsMd } from "@weaverse/hydrogen/next/server";
import { createShopifyReadClient } from "./shopify/client";
import { siteBaseUrl } from "./site";

export function agentsMdResponse(request: Request): Promise<Response> {
  return serveAgentsMd({
    request,
    storefront: createShopifyReadClient(request),
    origin: siteBaseUrl(),
  });
}
