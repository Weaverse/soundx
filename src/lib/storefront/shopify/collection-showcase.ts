import "server-only";

import { createHash } from "node:crypto";
import { gql } from "@shopify/hydrogen";
import { cacheLife } from "next/cache";
import {
  bestSellersFirst,
  hasRecommendationBestSellerTag,
} from "@/lib/storefront/recommendation-badge";
import { createShopifyReadClient } from "./client";
import { readShopifyEnv, SHOPIFY_READ_LOCALE } from "./env";
import { PAGE_SIZE } from "./main-collection";
import { formatListingProductCard } from "./product-card";
import { readRecommendationCards } from "./recommendation-card-query";

const SHOWCASE_INDEX = gql(`
  query CollectionShowcaseIndex($handle: String!, $first: Int!, $after: String) {
    collection(handle: $handle) {
      products(first: $first, after: $after) {
        nodes { id tags }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
`);

type Order = "raw" | "ranked";

export function parseShowcaseCursor(value: string) {
  let match = /^(raw|ranked)\.([a-f0-9]{64})\.([1-9][0-9]{0,15})$/.exec(value);
  if (!match || match[0] !== value) return undefined;
  let offset = Number(match[3]);
  if (!Number.isSafeInteger(offset) || offset % PAGE_SIZE !== 0)
    return undefined;
  return { order: match[1] as Order, version: match[2], offset };
}

function digest(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function storefrontIdentity() {
  let { storeDomain, privateStorefrontToken } = readShopifyEnv();
  return digest([storeDomain, SHOPIFY_READ_LOCALE, privateStorefrontToken]);
}

async function readShowcaseIndex(identity: string, handle: string) {
  "use cache";
  cacheLife({ stale: 0, revalidate: 60, expire: 300 });

  let storefront = createShopifyReadClient();
  let products = new Map<string, boolean>();
  let cursors = new Set<string>();
  let after: string | undefined;
  while (true) {
    let { data, errors } = await storefront.graphql(SHOWCASE_INDEX, {
      variables: { handle, first: 250, after },
    });
    if (!data || errors?.length) {
      throw new Error("Unable to read the Shopify showcase collection.");
    }
    if (!data.collection) {
      if (!after) return null;
      throw new Error(
        "Shopify showcase collection disappeared during pagination.",
      );
    }

    let { nodes, pageInfo } = data.collection.products;
    for (let node of nodes) {
      if (!products.has(node.id)) {
        products.set(node.id, hasRecommendationBestSellerTag(node.tags));
      }
    }
    if (!pageInfo.hasNextPage) break;
    let { endCursor } = pageInfo;
    if (!endCursor?.trim() || cursors.has(endCursor)) {
      throw new Error("Invalid Shopify showcase cursor.");
    }
    cursors.add(endCursor);
    after = endCursor;
  }

  let raw = [...products.keys()];
  let ranked = bestSellersFirst(raw, (id) => products.get(id) === true);
  return {
    ids: { raw, ranked },
    tagged: raw.filter((id) => products.get(id)),
    versions: {
      raw: digest([identity, handle, "raw", raw]),
      ranked: digest([identity, handle, "ranked", [...products]]),
    },
  };
}

type ShowcaseIndex = NonNullable<Awaited<ReturnType<typeof readShowcaseIndex>>>;

function browsePage(
  index: ShowcaseIndex,
  handle: string,
  order: Order,
  offset = 0,
) {
  let end = offset + PAGE_SIZE;
  let ids = index.ids[order];
  let cursor = `${order}.${index.versions[order]}.${end}`;
  return {
    ids: ids.slice(offset, end),
    nextHref:
      end < ids.length
        ? `/collections/${encodeURIComponent(handle)}?${new URLSearchParams({ after: cursor })}`
        : undefined,
  };
}

async function hydrateCards(ids: string[], taggedIds: string[]) {
  let tagged = new Set(taggedIds);
  // The first render may need both windows, with each lookup bounded to one page.
  let [first, extra] = await Promise.all([
    readRecommendationCards(ids.slice(0, PAGE_SIZE)),
    readRecommendationCards(ids.slice(PAGE_SIZE)),
  ]);
  return new Map(
    first.concat(extra).map(
      (product) =>
        [
          product.id,
          {
            ...formatListingProductCard(product),
            bestSeller: tagged.has(product.id),
          },
        ] as const,
    ),
  );
}

export async function readShowcaseFirstPages(handle: string) {
  let index = await readShowcaseIndex(storefrontIdentity(), handle);
  if (!index) return null;
  let raw = browsePage(index, handle, "raw");
  let ranked = browsePage(index, handle, "ranked");
  let ids = [...new Set([...raw.ids, ...ranked.ids])];
  let cards = await hydrateCards(ids, index.tagged);
  function slice(page: ReturnType<typeof browsePage>) {
    return {
      products: page.ids.map((id) => {
        let card = cards.get(id);
        if (!card) throw new Error("Missing showcase card.");
        return card;
      }),
      nextHref: page.nextHref,
    };
  }
  return { ...slice(raw), ranked: slice(ranked) };
}

export async function readShowcaseNextPage(
  handle: string,
  cursor: NonNullable<ReturnType<typeof parseShowcaseCursor>>,
) {
  let index = await readShowcaseIndex(storefrontIdentity(), handle);
  if (!index) return { status: "missing" } as const;
  let { order, offset, version } = cursor;
  if (index.versions[order] !== version || offset >= index.ids[order].length) {
    return { status: "stale" } as const;
  }
  let { ids, nextHref } = browsePage(index, handle, order, offset);
  let cards = await hydrateCards(ids, index.tagged);
  return {
    status: "ready",
    slice: { products: [...cards.values()], nextHref },
  } as const;
}
