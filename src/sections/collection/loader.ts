import "server-only";

import type { WeaverseNextComponentLoaderArgs } from "@weaverse/hydrogen/next/server";
import { readJudgeMeRating } from "@/lib/storefront/reviews/judge-me";
import { readPreviewRating } from "@/lib/storefront/reviews/preview";
import { readCollectionProducts } from "@/lib/storefront/shopify/collections";
import { readStorefrontLocale } from "@/lib/storefront/shopify/localization";
import { formatProductCard } from "@/lib/storefront/shopify/product-card";

const SECTION_PRODUCT_LIMIT = 6;
const TAB_PRODUCT_LIMIT = 4;

type CollectionLoaderSettings = {
  layout?: unknown;
  collection?: { handle?: unknown };
};

async function loadSelectedCollection(
  settings: CollectionLoaderSettings | undefined,
  limit: number,
  context: WeaverseNextComponentLoaderArgs["context"],
) {
  let handle = settings?.collection?.handle;

  if (typeof handle !== "string" || !handle.trim()) return null;

  let market = await readStorefrontLocale(context?.searchParams);
  let collection = await readCollectionProducts(handle.trim(), limit, {
    locale: market,
  });
  if (!collection) return null;

  return {
    title: collection.title,
    products: await Promise.all(
      collection.products.map(async (product) => {
        let card = formatProductCard(product, context?.i18n?.locale, market);
        return {
          ...card,
          rating:
            card.rating ??
            (await readJudgeMeRating(product.id)) ??
            readPreviewRating(product.id),
        };
      }),
    ),
  };
}

export async function loadCollection({
  data,
  context,
}: WeaverseNextComponentLoaderArgs) {
  let settings = data as CollectionLoaderSettings | undefined;

  if (settings?.layout === "tabs") return null;

  return loadSelectedCollection(settings, SECTION_PRODUCT_LIMIT, context);
}

export async function loadCollectionTab({
  data,
  context,
}: WeaverseNextComponentLoaderArgs) {
  return loadSelectedCollection(
    data as CollectionLoaderSettings | undefined,
    TAB_PRODUCT_LIMIT,
    context,
  );
}
