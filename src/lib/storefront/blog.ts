export function blogPath(blogHandle: string, articleHandle?: string) {
  let segments =
    articleHandle === undefined ? [blogHandle] : [blogHandle, articleHandle];
  if (
    segments.some((value) => !value || /^(?:\.|\.\.)$|[\\/\p{Cc}]/u.test(value))
  ) {
    throw new Error("Invalid Shopify handle");
  }
  return `/blogs/${segments.map(encodeURIComponent).join("/")}`;
}

export type ArticleDetail = Pick<
  BlogArticle,
  "id" | "title" | "publishedAt" | "image"
> & {
  handle: string;
  blogHref: string;
  canonical: string;
  author: string | null;
  contentHtml: string;
};

export type BlogArticle = {
  id: string;
  title: string;
  href: string | null;
  excerpt: string | null;
  publishedAt: string;
  readingMinutes: number | null;
  image: {
    url: string;
    altText: string | null;
    width: number | null;
    height: number | null;
  } | null;
};

export type BlogBatch = {
  articles: BlogArticle[];
  nextCursor: string | null;
};

export type BlogData = {
  title: string;
  handle: string;
  featured: BlogArticle[];
  list: BlogBatch;
  listOnly: BlogBatch;
};

export function uniqueArticles(articles: BlogArticle[]) {
  let seen = new Set<string>();
  return articles.filter(({ id }) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export async function fetchBlogBatch(handle: string, after: string) {
  let query = new URLSearchParams({ after });
  let response = await fetch(
    `/api/blogs/${encodeURIComponent(handle)}?${query}`,
  );
  if (!response.ok) throw new Error("Blog request failed");
  return (await response.json()) as BlogBatch;
}
