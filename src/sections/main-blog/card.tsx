import Link from "@/components/storefront-link";
import { useTranslation } from "@weaverse/hydrogen/next";
import { Icon } from "@/components/icon";
import { ArticleImage, ArticleMetadata } from "@/components/ui/article-card";
import type { BlogArticle } from "@/lib/storefront/blog";
import { resolveHeading } from "@/sections/heading-level";
import type { BLOG_DEFAULTS } from "./schema";

export function BlogCard({
  article,
  kind,
  settings,
}: {
  article: BlogArticle;
  kind: "lead" | "secondary" | "list";
  settings: typeof BLOG_DEFAULTS;
}) {
  let { t } = useTranslation();
  let { tag: Heading } = resolveHeading(
    settings.articleTitleHeadingLevel,
    "h2",
    "text-heading-h6",
  );
  let { href, title, excerpt, image } = article;
  let lead = kind === "lead";
  let content = (
    <>
      <div className="soundx-blog-media">
        <ArticleImage image={image} width={lead ? 1600 : 680} eager={lead} />
      </div>
      <div className="soundx-blog-copy">
        <Heading className="font-heading text-heading-h6">{title}</Heading>
        {kind === "list" ? (
          <ArticleMetadata
            className="soundx-blog-meta"
            publishedAt={article.publishedAt}
            readingMinutes={article.readingMinutes}
            showDate={settings.showDate}
            showReadingTime={settings.showReadingTime}
            readingTime={(minutes) => t("mainBlog.readingTime", { minutes })}
          />
        ) : (
          settings.showExcerpt &&
          excerpt && <p className="soundx-blog-excerpt">{excerpt}</p>
        )}
        {href && settings.readMoreLabel?.trim() && (
          <span className="soundx-blog-more">
            {settings.readMoreLabel}
            <Icon name="arrow-right" size={16} />
          </span>
        )}
      </div>
    </>
  );
  return (
    <article className="soundx-blog-post" data-kind={kind} tabIndex={-1}>
      {href ? (
        <Link className="soundx-blog-card" href={href}>
          {content}
        </Link>
      ) : (
        <div className="soundx-blog-card">{content}</div>
      )}
    </article>
  );
}
