import type { Metadata } from "next";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { blogPath } from "@/lib/storefront/blog";
import { storefrontMetadata } from "@/lib/storefront/seo";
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
  return storefrontMetadata({
    pathname: blogPath(blog.handle),
    title: seo?.title?.trim() || blog.title,
    description: seo?.description?.trim() || `Read ${blog.title} from SoundX.`,
    image: blog.featured[0]?.image?.url,
    page: data,
    noIndex: !data,
  });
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
