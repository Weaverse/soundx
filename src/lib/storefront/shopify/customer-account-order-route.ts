import "server-only";

import { type NextRequest, NextResponse } from "next/server";
import { orderRequest } from "@/app/account/account-navigation";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import {
  STUDIO_PATH_HEADER,
  STUDIO_QUERY_HEADER,
} from "@/lib/weaverse/studio-params";
import { readAccountAccess } from "./customer-account-access";
import { checkOrderAccess } from "./customer-account-order";
import { ACCOUNT_CACHE_CONTROL } from "./customer-account-routes";
import { readCustomerAccountConfig } from "./env";
import { NOT_FOUND_URL_HEADER } from "./not-found";

// Cache Components can commit a 200 shell before notFound(). Only verify
// ownership here. The page must authenticate again before reading details.
export async function handleOrderRoute(request: NextRequest, segment: string) {
  let headers = new Headers({
    "Cache-Control": ACCOUNT_CACHE_CONTROL,
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "same-origin",
  });
  let respond = (status: number, message: string) =>
    new Response(request.method === "HEAD" ? null : message, {
      status,
      headers,
    });
  if (request.method !== "GET" && request.method !== "HEAD") {
    headers.set("Allow", "GET, HEAD");
    return respond(405, "Method Not Allowed");
  }
  let missing = () => respond(404, STATIC_CONTENT.errors.notFoundHeading);
  let route = orderRequest(segment, request.nextUrl.searchParams);
  if (!route) return missing();
  let next = (publicOnly = false) => {
    let original = request.headers;
    if (
      !publicOnly &&
      !original.has(STUDIO_PATH_HEADER) &&
      !original.has(STUDIO_QUERY_HEADER) &&
      !original.has(NOT_FOUND_URL_HEADER)
    ) {
      return NextResponse.next({ headers });
    }
    let requestHeaders = new Headers(original);
    requestHeaders.delete(STUDIO_PATH_HEADER);
    requestHeaders.delete(STUDIO_QUERY_HEADER);
    requestHeaders.delete(NOT_FOUND_URL_HEADER);
    if (publicOnly) {
      requestHeaders.delete("cookie");
      requestHeaders.delete("authorization");
    }
    return NextResponse.next({ headers, request: { headers: requestHeaders } });
  };
  // Do not read an account or cart in an embedded design preview.
  if (route.preview || route.loginFailed) return next(true);

  try {
    let access = await readAccountAccess(request.headers.get("cookie"));
    if (access.state === "unavailable") return next();
    let redirect = (path: string) => {
      let origin = readCustomerAccountConfig()?.storefrontOrigin;
      return NextResponse.redirect(new URL(path, origin), { headers });
    };
    if (access.state !== "signed-in") {
      if (access.state === "signed-out") return redirect(route.login);
      return route.refresh ? redirect(route.refresh) : next();
    }

    let result = await checkOrderAccess(access, route.id);
    if (result.state === "missing") return missing();
    if (result.state === "failed")
      return respond(502, STATIC_CONTENT.account.loadError);
    if (result.state === "unauthorized")
      return route.refresh
        ? redirect(route.refresh)
        : respond(401, STATIC_CONTENT.account.sessionExpired);
    return next();
  } catch {
    return respond(503, STATIC_CONTENT.account.unavailable);
  }
}
