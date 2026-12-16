import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import type { BlogArticle } from "@/lib/storefront/blog";
import { storefrontImageUrl } from "@/lib/storefront/image";

export function ArticleImage({
  image,
  width = 960,
  eager = false,
}: Pick<BlogArticle, "image"> & { width?: number; eager?: boolean }) {
  if (!image) return null;
  return (
    // biome-ignore lint/performance/noImgElement: Shopify CDN image sizing is handled explicitly.
    <img
      src={storefrontImageUrl(image.url, width)}
      alt={image.altText || ""}
      width={image.width ?? undefined}
      height={image.height ?? undefined}
      loading={eager ? "eager" : "lazy"}
    />
  );
}

export function formatArticleDate(publishedAt: string) {
  let date = new Date(publishedAt);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function ArticleMetadata({
  publishedAt,
  readingMinutes,
  showDate,
  showReadingTime,
  readingTime = STATIC_CONTENT.articles.readingTime,
  className,
}: Pick<BlogArticle, "publishedAt" | "readingMinutes"> & {
  showDate?: boolean;
  showReadingTime?: boolean;
  readingTime?: (minutes: number) => string;
  className: string;
}) {
  let dated = showDate && formatArticleDate(publishedAt);
  let duration =
    showReadingTime && readingMinutes != null
      ? readingTime(readingMinutes)
      : null;
  if (!dated && !duration) return null;
  return (
    <p className={className}>
      {dated && <time dateTime={publishedAt}>{dated}</time>}
      {dated && duration && " · "}
      {duration}
    </p>
  );
}
