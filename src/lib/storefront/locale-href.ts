import { tryParseUrl } from "@/lib/url";

const INTERNAL_ORIGIN = "https://soundx.local";

export function withStorefrontLocale(
  href: string,
  searchParams: Pick<URLSearchParams, "get"> | null,
): string {
  let country = searchParams?.get("country");
  let language = searchParams?.get("language");

  if (
    (!country && !language) ||
    !href.startsWith("/") ||
    href.startsWith("//")
  ) {
    return href;
  }

  let url = tryParseUrl(href, INTERNAL_ORIGIN);
  if (
    !url ||
    url.origin !== INTERNAL_ORIGIN ||
    /^\/(?:api|admin|checkout|checkouts|_next)(?:\/|$)/.test(url.pathname) ||
    /^\/account\/(?:login|logout|authorize)(?:\/|$)/.test(url.pathname) ||
    url.searchParams.has("country") ||
    url.searchParams.has("language")
  )
    return href;

  if (country) url.searchParams.set("country", country);
  if (language) url.searchParams.set("language", language);

  return `${url.pathname}${url.search}${url.hash}`;
}
