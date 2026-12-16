import { tryParseUrl } from "@/lib/url";

export function parseArticleDestination(value: unknown) {
  if (typeof value !== "string" || /[\s\p{Cc}\\]/u.test(value)) return null;
  // Check the original path before URL parsing normalizes dot segments.
  let parts = /^https?:\/\/[^/@?#]+(\/[^?#]*)?(?:[?#].*)?$/i.exec(value);
  if (!parts) return null;
  let path = parts[1] ?? "";
  if (
    /%(?![\da-f]{2})/i.test(value) ||
    /%2f|%5c|(?:^|\/)(?:\.|%2e){1,2}(?:\/|$)/i.test(path)
  )
    return null;
  let url = tryParseUrl(value);
  if (
    !url?.host ||
    (url.protocol !== "https:" && url.protocol !== "http:") ||
    url.username ||
    url.password
  )
    return null;
  return url;
}

export function estimateReadingMinutes(content: string) {
  let words =
    content.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  return words ? Math.max(1, Math.ceil(words / 200)) : null;
}
