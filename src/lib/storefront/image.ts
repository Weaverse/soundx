import { tryParseUrl } from "@/lib/url";

function storefrontImage(src: string) {
  let url = tryParseUrl(src);
  return url && /(^|\.)(cdn\.shopify\.com|mock\.shop)$/.test(url.hostname)
    ? url
    : null;
}

export function isStorefrontImage(src: string) {
  return storefrontImage(src) !== null;
}

export function storefrontImageUrl(src: string, width: number) {
  let url = storefrontImage(src);
  if (!url) return src;
  url.searchParams.set("width", String(width));
  return url.href;
}
