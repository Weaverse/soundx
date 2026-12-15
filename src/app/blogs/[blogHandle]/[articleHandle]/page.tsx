import {
  formatWeaverseNextSeoMetadata,
  getWeaverseNextSeoMetadata,
} from "@weaverse/hydrogen/next/server";
import type { Metadata } from "next";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { blogPath } from "@/lib/storefront/blog";
import { readArticleDetail } from "@/lib/storefront/shopify/article-detail";
import { resourceNotFound } from "@/lib/storefront/shopify/not-found";
import { WeaversePage } from "@/lib/weaverse/page";
import type { SearchParams } from "@/lib/weaverse/request-info";
import { loadWeaversePage, weaverseProjectId } from "@/lib/weaverse/server";
import { ArticleError } from "./article-error";
import { ArticleLoading } from "./article-loading";

type ArticleProps = {
  params: Promise<{ blogHandle: string; articleHandle: string }>;
  searchParams: Promise<SearchParams>;
};

const LOAD_ARTICLE = cache(
  async (blogHandle: string, articleHandle: string, query: string) => {
    try {
      let [result, page] = await Promise.allSettled([
        readArticleDetail(blogHandle, articleHandle),
        loadWeaversePage({
          type: "ARTICLE",
          handle: articleHandle,
          pathname: blogPath(blogHandle, articleHandle),
          searchParams: JSON.parse(query),
        }),
      ]);
      if (result.status === "rejected") return { error: true } as const;
      if (result.value === null) return null;
      if (page.status === "rejected") return { error: true } as const;
      return { ...result.value, data: page.value };
    } catch {
      return { error: true } as const;
    }
  },
);

async function resolveArticle({ params, searchParams }: ArticleProps) {
  await connection();
  let [{ blogHandle, articleHandle }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  let result = await LOAD_ARTICLE(
    blogHandle,
    articleHandle,
    JSON.stringify(query),
  );
  if (result === null) return resourceNotFound();
  return result;
}

export async function generateMetadata(props: ArticleProps): Promise<Metadata> {
  let result = await resolveArticle(props);
  if ("error" in result) return { robots: { index: false } };
  let { article, seo, excerpt, data } = result;
  let metadata = getWeaverseNextSeoMetadata(data);
  let fallback = formatWeaverseNextSeoMetadata({
    title: seo?.title?.trim() || article.title,
    description: seo?.description?.trim() || excerpt?.trim() || undefined,
  });
  let title = metadata.title || fallback.title;
  let description = metadata.description || fallback.description;
  let graph = metadata.openGraph;
  return {
    ...metadata,
    title,
    description,
    alternates: { canonical: article.canonical },
    openGraph: {
      type: "article",
      url: article.canonical,
      title: graph?.title || title,
      description: graph?.description || description,
      images:
        graph?.images ??
        (article.image
          ? [new URL(article.image.url, article.canonical).href]
          : undefined),
    },
  };
}

async function ArticleContent(props: ArticleProps) {
  let result = await resolveArticle(props);
  if ("error" in result) return <ArticleError />;
  if (!result.data) return null;
  return (
    <WeaversePage
      data={result.data}
      projectId={weaverseProjectId() ?? ""}
      dataContext={{ article: result.article }}
    />
  );
}

export default function ArticlePage(props: ArticleProps) {
  return (
    <main>
      <Suspense fallback={<ArticleLoading />}>
        <ArticleContent {...props} />
      </Suspense>
    </main>
  );
}
