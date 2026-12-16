import "server-only";

import { handleShopifyRedirects } from "@shopify/hydrogen";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { isStudioParam } from "@/lib/weaverse/studio-params";
import { createShopifyReadClient } from "./client";
import { SHOPIFY_ROUTE_TEMPLATES } from "./route-templates";

export const NOT_FOUND_URL_HEADER = "x-soundx-not-found-url";

type RequestHeaders = Pick<Headers, "get">;

export function isDocumentRequest(headers: RequestHeaders) {
  let destination = headers.get("sec-fetch-dest");
  if (destination)
    return destination === "document" || destination === "iframe";
  let accept = headers.get("accept");
  return !accept || accept === "*/*" || accept.includes("text/html");
}

export async function findNotFoundRedirect(headers: RequestHeaders) {
  let url = headers.get(NOT_FOUND_URL_HEADER);
  if (!url) return null;
  // Next strips Flight headers in Proxy and restores them before rendering.
  if (headers.get("rsc") !== "1" && !isDocumentRequest(headers)) return null;

  try {
    let original = new URL(url);
    // Shopify appends the source query to the target, which can be external.
    for (let name of original.searchParams.keys()) {
      if (
        isStudioParam(name) ||
        name === "weaverseApiKey" ||
        name === "weaverseDraftId" ||
        name === "weaverseDraftToken"
      ) {
        return null;
      }
    }
    let request = new Request(original);
    let response = await handleShopifyRedirects({
      request,
      storefrontClient: createShopifyReadClient(request),
      routeTemplates: SHOPIFY_ROUTE_TEMPLATES,
    });
    return response?.headers.get("location") ?? null;
  } catch {
    // A missing Shopify configuration or failed lookup still has a usable 404.
    return null;
  }
}

export const redirectMissingRequest = cache(async () => {
  let location = await findNotFoundRedirect(await headers());
  if (location) permanentRedirect(location);
});

export async function resourceNotFound(): Promise<never> {
  await redirectMissingRequest();
  notFound();
}
