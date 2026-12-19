"use client";

import Link from "@/components/storefront-link";
import { useTranslation, useWeaverse } from "@weaverse/hydrogen/next";
import type { Ref } from "react";
import { Icon } from "@/components/icon";
import { ArticleImage, formatArticleDate } from "@/components/ui/article-card";
import { cn } from "@/lib/cn";
import type { ArticleDetail } from "@/lib/storefront/blog";
import {
  SECTION_VERTICAL_PADDING,
  type SectionLayoutProps,
} from "@/sections/section-layout";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { ARTICLE_DEFAULTS } from "./schema";
import { ArticleShare } from "./share";
import "./main-article.css";

type ArticleProps = WeaverseElementProps &
  SectionLayoutProps &
  Partial<typeof ARTICLE_DEFAULTS> & { ref?: Ref<HTMLElement> };

export default function MainArticle({
  ref,
  className,
  contentWidth = "design-default",
  verticalPadding = "design-default",
  eyebrow = ARTICLE_DEFAULTS.eyebrow,
  showByline = ARTICLE_DEFAULTS.showByline,
  overlayOpacity = ARTICLE_DEFAULTS.overlayOpacity,
  showMeta = ARTICLE_DEFAULTS.showMeta,
  showShare = ARTICLE_DEFAULTS.showShare,
  backLinkLabel,
  ...props
}: ArticleProps) {
  let article = useWeaverse()?.dataContext?.article as
    | ArticleDetail
    | undefined;
  let { t } = useTranslation();
  let author = article?.author;
  let date = article && formatArticleDate(article.publishedAt);
  let time = date && <time dateTime={article?.publishedAt}>{date}</time>;
  let meta = showMeta && (author || date);
  let opacity = Number.isFinite(overlayOpacity)
    ? Math.max(0, Math.min(60, overlayOpacity))
    : ARTICLE_DEFAULTS.overlayOpacity;
  let back = backLinkLabel?.trim();

  return (
    <article
      {...elementAttributes(props)}
      ref={ref}
      className={cn(
        "soundx-main-article bg-surface-subtle font-sans text-ui-base text-text-main",
        SECTION_VERTICAL_PADDING[verticalPadding],
        className,
      )}
      data-content-width={contentWidth}
    >
      {article && (
        <div className="soundx-main-article-inner">
          <header
            className={cn(
              "relative isolate flex flex-col justify-end gap-4 overflow-hidden rounded-md bg-text-main p-6 text-text-inverse min-[1024px]:p-20",
              article.image && "min-h-[524px] min-[1024px]:min-h-[640px]",
            )}
          >
            {article.image && (
              <div className="absolute inset-0 -z-10 [&>img]:size-full [&>img]:object-cover">
                <ArticleImage image={article.image} width={2640} eager />
                <div
                  className="absolute inset-0 bg-black"
                  style={{ opacity: opacity / 100 }}
                />
              </div>
            )}
            <div className="flex flex-col gap-2">
              {eyebrow?.trim() && (
                <p className="text-ui-base-medium leading-normal">{eyebrow}</p>
              )}
              <h1 className="font-heading text-heading-h4 min-[1024px]:max-w-[720px] min-[1024px]:text-heading-h3">
                {article.title}
              </h1>
            </div>
            {showByline && (author || date) && (
              <p>
                {author && (
                  <span>
                    {t("article.by")} {author}
                  </span>
                )}
                {author && date && " | "}
                {time}
              </p>
            )}
          </header>
          <div className="mx-auto mt-16 flex max-w-[1024px] flex-col gap-10 pb-6">
            {(meta || showShare) && (
              <div className="flex flex-col items-start gap-4 rounded-md bg-background px-5 py-6 min-[768px]:flex-row min-[768px]:items-center min-[768px]:px-10">
                {meta && (
                  <div className="flex min-w-0 flex-wrap gap-x-5 gap-y-2 text-text-subtle">
                    {author && (
                      <span>
                        {t("article.author")} {author}
                      </span>
                    )}
                    {date && (
                      <span>
                        {t("article.publishedOn")} {time}
                      </span>
                    )}
                  </div>
                )}
                {showShare && (
                  <ArticleShare key={article.canonical} article={article} />
                )}
              </div>
            )}
            {article.contentHtml && (
              <div
                className="soundx-main-article-body mb-2 font-body text-body"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: The article query sanitizes HTML and URLs on the server.
                dangerouslySetInnerHTML={{ __html: article.contentHtml }}
              />
            )}
            <Link
              className="inline-flex items-center gap-1 self-start text-emphasis"
              href={article.blogHref}
            >
              <Icon name="arrow-left" size={24} strokeWidth={1.5} />
              {back && back !== ARTICLE_DEFAULTS.backLinkLabel
                ? back
                : t("article.back")}
            </Link>
          </div>
        </div>
      )}
    </article>
  );
}

export { schema } from "./schema";
