import "server-only";

import { gql } from "@shopify/hydrogen";
import { cacheLife } from "next/cache";
import { createShopifyReadClient } from "./client";
import { readCollectionDirectory } from "./collections";

const SITEMAP_PRODUCTS = gql(`
  query SitemapProducts($after: String, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 250, after: $after) {
      nodes { handle }
      pageInfo { hasNextPage endCursor }
    }
  }
`);

const SITEMAP_BLOGS = gql(`
  query SitemapBlogs($after: String, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    blogs(first: 250, after: $after) {
      nodes { handle }
      pageInfo { hasNextPage endCursor }
    }
  }
`);

const SITEMAP_ARTICLES = gql(`
  query SitemapArticles($after: String, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    articles(first: 250, after: $after) {
      nodes { handle blog { handle } }
      pageInfo { hasNextPage endCursor }
    }
  }
`);

type SitemapConnection<Node> = {
  nodes: Node[];
  pageInfo: { hasNextPage: boolean; endCursor?: string | null };
};

async function readNodes<Node>(
  resource: string,
  read: (
    after: string | undefined,
  ) => Promise<SitemapConnection<Node> | null | undefined>,
) {
  let results: Node[] = [];
  let seenCursors = new Set<string>();
  let after: string | undefined;

  while (true) {
    let connection = await read(after);
    if (!connection) {
      throw new Error(`Could not read Shopify ${resource} for the sitemap.`);
    }

    let { nodes, pageInfo } = connection;
    results.push(...nodes);
    if (!pageInfo.hasNextPage) return results;

    let { endCursor } = pageInfo;
    if (!endCursor?.trim() || seenCursors.has(endCursor)) {
      throw new Error(`Invalid Shopify ${resource} sitemap cursor.`);
    }
    seenCursors.add(endCursor);
    after = endCursor;
  }
}

export async function readSitemapCatalog() {
  "use cache";
  cacheLife("hours");

  let client = createShopifyReadClient();
  let [products, collections, blogs, articles] = await Promise.all([
    readNodes("products", async (after) => {
      let { data, errors } = await client.graphql(SITEMAP_PRODUCTS, {
        variables: { after },
      });
      return errors?.length ? null : data?.products;
    }),
    readCollectionDirectory(),
    readNodes("blogs", async (after) => {
      let { data, errors } = await client.graphql(SITEMAP_BLOGS, {
        variables: { after },
      });
      return errors?.length ? null : data?.blogs;
    }),
    readNodes("articles", async (after) => {
      let { data, errors } = await client.graphql(SITEMAP_ARTICLES, {
        variables: { after },
      });
      return errors?.length ? null : data?.articles;
    }),
  ]);
  return {
    products: products.map(({ handle }) => handle),
    collections: collections.map(({ handle }) => handle),
    blogs: blogs.map(({ handle }) => handle),
    articles,
  };
}
