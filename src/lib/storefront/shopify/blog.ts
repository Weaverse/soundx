import "server-only";

import { gql } from "@shopify/hydrogen";
import { estimateReadingMinutes } from "@/lib/storefront/article";
import {
  type BlogArticle,
  type BlogData,
  blogPath,
  uniqueArticles,
} from "@/lib/storefront/blog";
import { createShopifyReadClient } from "./client";

const FEATURED_COUNT = 4;
const BATCH_SIZE = 6;

const BLOG_QUERY = gql(`
  query BlogFeed($handle: String!, $first: Int!, $after: String) {
    blog(handle: $handle) {
      handle
      title
      seo { title description }
      articles(first: $first, after: $after, sortKey: PUBLISHED_AT, reverse: true) {
        edges {
          cursor
          node {
            id handle title publishedAt excerpt content
            image { url altText width height }
          }
        }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`);

async function readFeed(handle: string, after?: string, request?: Request) {
  let first = after ? BATCH_SIZE : FEATURED_COUNT + BATCH_SIZE;
  let { data, errors } = await createShopifyReadClient(request).graphql(
    BLOG_QUERY,
    { variables: { handle, first, after } },
  );
  if (errors?.length || data?.blog === undefined) {
    throw new Error("Could not read Shopify blog");
  }
  if (data.blog === null) return null;

  let { articles, title, seo, handle: blogHandle } = data.blog;
  let { edges, pageInfo } = articles;
  let cards = edges.map(
    ({ node }): BlogArticle => ({
      id: node.id,
      title: node.title,
      excerpt: node.excerpt ?? null,
      publishedAt: node.publishedAt,
      image: node.image ?? null,
      href: blogPath(blogHandle, node.handle),
      readingMinutes: estimateReadingMinutes(node.content),
    }),
  );

  function batch(count: number) {
    let more = edges.length > count || pageInfo.hasNextPage;
    let cursor =
      edges.length > count ? edges[count - 1].cursor : pageInfo.endCursor;
    if (more && (!cursor?.trim() || cursor === after)) {
      throw new Error("Invalid Shopify blog cursor");
    }
    return {
      articles: uniqueArticles(cards.slice(0, count)),
      nextCursor: more ? (cursor ?? null) : null,
    };
  }

  return { handle: blogHandle, title, seo, batch };
}

export async function readBlog(handle: string) {
  let feed = await readFeed(handle);
  if (!feed) return null;
  let { articles, nextCursor } = feed.batch(FEATURED_COUNT + BATCH_SIZE);
  let blog: BlogData = {
    handle: feed.handle,
    title: feed.title,
    featured: articles.slice(0, FEATURED_COUNT),
    list: { articles: articles.slice(FEATURED_COUNT), nextCursor },
    // The first six edges are already available even when Shopify is exhausted.
    listOnly: feed.batch(BATCH_SIZE),
  };
  return { blog, seo: feed.seo };
}

export async function readMoreArticles(
  handle: string,
  after: string,
  request: Request,
) {
  let feed = await readFeed(handle, after, request);
  return feed?.batch(BATCH_SIZE) ?? null;
}
