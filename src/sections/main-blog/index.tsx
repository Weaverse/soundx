"use client";

import { useTranslation, useWeaverse } from "@weaverse/hydrogen/next";
import {
  type CSSProperties,
  type Ref,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "@/components/icon";
import { BreadcrumbList } from "@/components/ui/breadcrumb-list";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  type BlogData,
  fetchBlogBatch,
  uniqueArticles,
} from "@/lib/storefront/blog";
import { resolveHeading } from "@/sections/heading-level";
import {
  SECTION_VERTICAL_PADDING,
  type SectionLayoutProps,
} from "@/sections/section-layout";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { BlogCard } from "./card";
import { BLOG_DEFAULTS } from "./schema";
import "./main-blog.css";

type BlogProps = WeaverseElementProps &
  SectionLayoutProps &
  Partial<typeof BLOG_DEFAULTS> & { ref?: Ref<HTMLElement> };

export default function MainBlog({
  ref,
  className,
  contentWidth = "design-default",
  verticalPadding = "design-default",
  ...props
}: BlogProps) {
  let blog = useWeaverse()?.dataContext?.blog as BlogData | undefined;
  let settings = { ...BLOG_DEFAULTS, ...props };
  let { t } = useTranslation();
  let { tag: Heading } = resolveHeading(settings.headingLevel, "h1", "");
  let title = settings.heading?.trim() || blog?.title;
  return (
    <section
      {...elementAttributes(props)}
      ref={ref}
      className={cn(
        "soundx-blog bg-surface-subtle font-sans text-ui-base text-text-main",
        SECTION_VERTICAL_PADDING[verticalPadding],
        className,
      )}
      data-content-width={contentWidth}
      style={{ "--blog-meta": settings.metadataColor } as CSSProperties}
    >
      {blog && (
        <div className="soundx-blog-inner">
          <header className="mb-10">
            {settings.showBreadcrumb && (
              <nav
                aria-label={t("mainBlog.breadcrumb")}
                className="mb-6 text-text-subtle"
              >
                <BreadcrumbList
                  home={t("mainBlog.home")}
                  current={title || blog.title}
                  separator={<Icon name="caret-right" size={12} />}
                />
              </nav>
            )}
            <Heading className="font-heading text-heading-h4 min-[1024px]:text-heading-h3">
              {title}
            </Heading>
          </header>
          <BlogFeed
            key={`${blog.handle}:${settings.showFeatured}`}
            blog={blog}
            settings={settings}
          />
        </div>
      )}
    </section>
  );
}

function BlogFeed({
  blog,
  settings,
}: {
  blog: BlogData;
  settings: typeof BLOG_DEFAULTS;
}) {
  let { t } = useTranslation();
  let featured = settings.showFeatured ? blog.featured : [];
  let [batch, setBatch] = useState(
    settings.showFeatured ? blog.list : blog.listOnly,
  );
  let [status, setStatus] = useState<"idle" | "pending" | "error">("idle");
  let busy = useRef(false);
  let list = useRef<HTMLDivElement>(null);
  let focusIndex = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (status === "pending") return;
    busy.current = false;
    let index = focusIndex.current;
    focusIndex.current = null;
    if (index === null || index >= batch.articles.length) return;
    let card = list.current?.children.item(index);
    if (card instanceof HTMLElement) (card.querySelector("a") ?? card).focus();
  }, [status, batch.articles.length]);

  async function loadMore(button: HTMLButtonElement) {
    if (busy.current || !batch.nextCursor) return;
    busy.current = true;
    setStatus("pending");
    try {
      let next = await fetchBlogBatch(blog.handle, batch.nextCursor);
      let articles = uniqueArticles([
        ...featured,
        ...batch.articles,
        ...next.articles,
      ]).slice(featured.length);
      if (document.activeElement === button) {
        if (articles.length > batch.articles.length) {
          focusIndex.current = batch.articles.length;
        } else if (!next.nextCursor) {
          focusIndex.current = articles.length - 1;
        }
      }
      setBatch({ articles, nextCursor: next.nextCursor });
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  let [lead, ...secondary] = featured;
  let pending = status === "pending";
  return (
    <>
      {lead && (
        <div className="soundx-blog-featured">
          <BlogCard article={lead} kind="lead" settings={settings} />
          {secondary.length > 0 && (
            <div className="soundx-blog-secondary">
              {secondary.map((article) => (
                <BlogCard
                  key={article.id}
                  article={article}
                  kind="secondary"
                  settings={settings}
                />
              ))}
            </div>
          )}
        </div>
      )}
      {batch.articles.length > 0 ? (
        <div className="soundx-blog-list" ref={list}>
          {batch.articles.map((article) => (
            <BlogCard
              key={article.id}
              article={article}
              kind="list"
              settings={settings}
            />
          ))}
        </div>
      ) : (
        !lead && <p>{t("mainBlog.empty")}</p>
      )}
      {batch.nextCursor && (
        <div className="mt-16 text-center">
          {status === "error" && <p role="alert">{t("mainBlog.error")}</p>}
          <Button
            className="soundx-blog-load uppercase"
            variant="secondary"
            withBorder={false}
            aria-disabled={pending}
            aria-busy={pending}
            onClick={(event) => loadMore(event.currentTarget)}
          >
            {pending
              ? t("mainBlog.loading")
              : settings.loadMoreLabel?.trim() || t("mainBlog.loadMore")}
          </Button>
        </div>
      )}
    </>
  );
}

export { schema } from "./schema";
