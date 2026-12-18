import { tryParseUrl } from "@/lib/url";

export type MarketLanguage = { code: string; name: string };
export type MarketCountry = {
  code: string;
  name: string;
  currency: string;
  symbol: string;
  defaultLanguage: string;
  languages: MarketLanguage[];
};
export type MarketChoice = { country: string; language: string };
export type AppliedMarket = MarketChoice & { currency: string };
export type MarketSnapshot = {
  applied: AppliedMarket;
  countries: MarketCountry[];
};

export type MarketCartAdjustment = {
  lineId: string;
  title: string;
  variant: string;
  handle?: string;
  quantity: number;
  removed: boolean;
};

export type MarketApplyResponse = {
  href: string;
  cartAdjustments: MarketCartAdjustment[];
};

export function selectedMarketParams(params: Pick<URLSearchParams, "getAll">) {
  let country = params.getAll("country");
  let language = params.getAll("language");
  return new URLSearchParams([
    ...(country.length === 1 ? [["country", country[0]]] : []),
    ...(language.length === 1 ? [["language", language[0]]] : []),
  ]);
}

export function marketReturnUrl(path: string, origin: string) {
  if (!path.startsWith("/") || path.startsWith("//") || path.length > 8192)
    return null;
  let url = tryParseUrl(path, origin);
  return url?.origin === origin && !url.pathname.startsWith("/api/")
    ? url
    : null;
}

export function marketApplyHref(
  url: URL,
  current: AppliedMarket,
  next: AppliedMarket,
) {
  let params = url.searchParams;
  if (next.country !== current.country || next.language !== current.language) {
    params.delete("after");
    params.delete("before");
  }
  if (next.currency !== current.currency) {
    params.delete("filter.v.price.gte");
    params.delete("filter.v.price.lte");
  }
  params.set("country", next.country);
  params.set("language", next.language);
  return `${url.pathname}${url.search}${url.hash}`;
}
