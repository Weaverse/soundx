import "server-only";

import type { WeaverseNextComponentLoaderArgs } from "@weaverse/hydrogen/next/server";
import {
  estimateReadingMinutes,
  parseArticleDestination,
} from "@/lib/storefront/article";
import { readArticleItem } from "@/lib/storefront/shopify/articles";
import { readShopifyEnv } from "@/lib/storefront/shopify/env";
import { tryParseUrl } from "@/lib/url";

export function parseArticleUrl(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return null;
  let input = value.trim();
  let absolute = /^https?:\/\//i.test(input);
  if (
    !input.startsWith("/") &&
    !absolute &&
    !/^(?:[a-z]{2}(?:-[a-z]{2})?\/)?blogs\//i.test(input)
  )
    return null;
  if (input.startsWith("//") || input.includes("\\")) return null;
  let url = absolute
    ? tryParseUrl(input)
    : tryParseUrl(input, "https://article-path.invalid");
  let match = url?.pathname.match(
    /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?blogs\/([^/]+)\/([^/]+)\/?$/i,
  );
  if (!match) return null;
  try {
    let blogHandle = decodeURIComponent(match[1]);
    let articleHandle = decodeURIComponent(match[2]);
    let validHandle = /^[\p{L}\p{N}_-]+$/u;
    if (!validHandle.test(blogHandle) || !validHandle.test(articleHandle))
      return null;
    return { blogHandle, articleHandle };
  } catch {
    return null;
  }
}

export { estimateReadingMinutes };

export async function loadArticleItem({
  data,
}: WeaverseNextComponentLoaderArgs) {
  let articleUrl = (data as { articleUrl?: unknown } | undefined)?.articleUrl;
  let handles = parseArticleUrl(articleUrl);
  if (!handles) return null;
  let article = await readArticleItem(
    handles.blogHandle,
    handles.articleHandle,
  );
  if (!article) return null;
  let { content, onlineStoreUrl, primaryDomainUrl, ...card } = article;
  let href = parseArticleDestination(onlineStoreUrl)?.href ?? null;
  if (
    !href &&
    handles.blogHandle === card.blog.handle &&
    handles.articleHandle === card.handle
  ) {
    let authoredUrl = parseArticleDestination(articleUrl);
    if (
      authoredUrl &&
      !authoredUrl.port &&
      (authoredUrl.host === readShopifyEnv().storeDomain ||
        authoredUrl.host === parseArticleDestination(primaryDomainUrl)?.host)
    ) {
      href = authoredUrl.href;
    }
  }
  return { ...card, href, readingMinutes: estimateReadingMinutes(content) };
}
