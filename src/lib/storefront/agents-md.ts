import "server-only";

import { serveAgentsMd } from "@weaverse/hydrogen/next/server";
import { connection } from "next/server";
import { createShopifyReadClient } from "./shopify/client";
import { siteBaseUrl } from "./site";

export async function agentsMdResponse(request: Request): Promise<Response> {
  await connection();
  return serveAgentsMd({
    request,
    storefront: createShopifyReadClient(request),
    origin: siteBaseUrl(),
  });
}
