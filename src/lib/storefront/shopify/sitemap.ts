import "server-only";

import { gql } from "@shopify/hydrogen";
import { cacheLife } from "next/cache";
import { createShopifyReadClient } from "./client";
import { readCollectionDirectory } from "./collections";

const SITEMAP_PRODUCTS = gql(`
  query SitemapProducts($after: String) {
    products(first: 250, after: $after) {
      nodes { handle }
      pageInfo { hasNextPage endCursor }
    }
  }
`);

async function readProductHandles() {
  let client = createShopifyReadClient();
  let handles = new Set<string>();
  let seenCursors = new Set<string>();
  let after: string | undefined;

  while (true) {
    let { data, errors } = await client.graphql(SITEMAP_PRODUCTS, {
      variables: { after },
    });
    if (errors?.length || !data?.products) {
      throw new Error("Could not read Shopify products for the sitemap.");
    }

    let { nodes, pageInfo } = data.products;
    for (let { handle } of nodes) handles.add(handle);
    if (!pageInfo.hasNextPage) return [...handles];

    let { endCursor } = pageInfo;
    if (!endCursor || seenCursors.has(endCursor)) {
      throw new Error("Invalid Shopify sitemap cursor.");
    }
    seenCursors.add(endCursor);
    after = endCursor;
  }
}

export async function readSitemapCatalog() {
  "use cache";
  cacheLife("hours");

  let [products, collections] = await Promise.all([
    readProductHandles(),
    readCollectionDirectory(),
  ]);
  return {
    products,
    collections: collections.map(({ handle }) => handle),
  };
}
