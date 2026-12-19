"use client";

import Link from "@/components/storefront-link";
import { type Ref, useContext } from "react";
import { ArticleImage, ArticleMetadata } from "@/components/ui/article-card";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { useArticlesPreview } from "./blocks";
import { ARTICLES_CONTEXT } from "./context";
import type { loadArticleItem } from "./loader";
import { ARTICLE_EXAMPLES } from "./schema";

export type ArticleData = NonNullable<
  Awaited<ReturnType<typeof loadArticleItem>>
>;

export default function ArticleItem({
  loaderData,
  articleUrl,
  previewIndex = 0,
  className,
  ref,
  ...rest
}: WeaverseElementProps & {
  loaderData?: ArticleData | null;
  articleUrl?: string;
  previewIndex?: number;
  ref?: Ref<HTMLElement>;
}) {
  let settings = useContext(ARTICLES_CONTEXT);
  let preview = useArticlesPreview();
  let attributes = elementAttributes(rest);
  let example =
    preview && !articleUrl?.trim()
      ? ARTICLE_EXAMPLES[settings?.layout ?? "grid"][previewIndex]
      : undefined;
  let data =
    loaderData ??
    (example && {
      title: example.title,
      href: "",
      image: { url: example.image, altText: "", width: 1254, height: 1254 },
      excerpt:
        "Designed to amplify your listening experience and tone down our environmental impact.",
      publishedAt: "2026-08-05",
      readingMinutes: 5,
    });
  if (!data)
    return <article {...attributes} ref={ref} className={className} hidden />;
  let { title, href, image, excerpt, publishedAt, readingMinutes } = data;
  let grid = settings?.layout === "grid";
  let defaultTypography = "soundx-article-title-default";
  let { tag: Heading, typography } = resolveHeading(
    settings?.articleTitleHeadingLevel,
    "h3",
    defaultTypography,
  );
  let body = (
    <>
      <div className="soundx-article-image">
        <ArticleImage image={image} />
        {grid && (
          <div className="soundx-article-overlay" aria-hidden="true">
            {href && settings?.readMoreLabel && (
              <span className="soundx-article-overlay-label">
                {settings.readMoreLabel} <span>→</span>
              </span>
            )}
          </div>
        )}
      </div>
      <div className="soundx-article-info">
        <Heading
          className={cn(
            "soundx-article-title",
            typography,
            typography !== defaultTypography && "font-heading",
          )}
        >
          {title}
        </Heading>
        {grid ? (
          <ArticleMetadata
            className="soundx-article-meta"
            publishedAt={publishedAt}
            readingMinutes={readingMinutes}
            showDate={settings?.showDate}
            showReadingTime={settings?.showReadingTime}
          />
        ) : (
          <>
            {settings?.showExcerpt && excerpt && (
              <p className="soundx-article-excerpt">{excerpt}</p>
            )}
            {href && settings?.readMoreLabel && (
              <span className="soundx-article-more">
                {settings.readMoreLabel} <span aria-hidden="true">→</span>
              </span>
            )}
          </>
        )}
      </div>
    </>
  );
  return (
    <article
      {...attributes}
      ref={ref}
      className={cn("soundx-article", className)}
      data-article-ready=""
    >
      {href ? (
        <Link href={href} className="soundx-article-link">
          {body}
        </Link>
      ) : (
        <div className="soundx-article-link">{body}</div>
      )}
    </article>
  );
}
export { articleItemSchema as schema } from "./schema";
