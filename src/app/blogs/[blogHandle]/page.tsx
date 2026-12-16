import {
  formatWeaverseNextSeoMetadata,
  getWeaverseNextSeoMetadata,
} from "@weaverse/hydrogen/next/server";
import type { Metadata } from "next";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { readBlog } from "@/lib/storefront/shopify/blog";
import { resourceNotFound } from "@/lib/storefront/shopify/not-found";
import { WeaversePage } from "@/lib/weaverse/page";
import type { SearchParams } from "@/lib/weaverse/request-info";
import { loadWeaversePage, weaverseProjectId } from "@/lib/weaverse/server";
import { BlogLoading } from "./blog-loading";

type BlogProps = {
  params: Promise<{ blogHandle: string }>;
  searchParams: Promise<SearchParams>;
};

const LOAD_BLOG = cache(async (handle: string, query: string) => {
  let [result, data] = await Promise.all([
    readBlog(handle),
    loadWeaversePage({
      type: "BLOG",
      handle,
      pathname: `/blogs/${encodeURIComponent(handle)}`,
      searchParams: JSON.parse(query),
    }),
  ]);
  if (!result) return resourceNotFound();
  return { ...result, data };
});

async function resolveBlog({ params, searchParams }: BlogProps) {
  await connection();
  let [{ blogHandle }, query] = await Promise.all([params, searchParams]);
  return LOAD_BLOG(blogHandle, JSON.stringify(query));
}

export async function generateMetadata(props: BlogProps): Promise<Metadata> {
  let { blog, seo, data } = await resolveBlog(props);
  let metadata = getWeaverseNextSeoMetadata(data);
  let fallback = formatWeaverseNextSeoMetadata({
    title: seo?.title?.trim() || blog.title,
    description: seo?.description?.trim() || undefined,
  });
  return {
    ...metadata,
    title: metadata.title || fallback.title,
    description: metadata.description || fallback.description,
  };
}

async function BlogContent(props: BlogProps) {
  let { blog, data } = await resolveBlog(props);
  if (!data) return null;
  return (
    <WeaversePage
      data={data}
      projectId={weaverseProjectId() ?? ""}
      dataContext={{ blog }}
    />
  );
}

export default function BlogPage(props: BlogProps) {
  return (
    <main>
      <Suspense fallback={<BlogLoading />}>
        <BlogContent {...props} />
      </Suspense>
    </main>
  );
}
