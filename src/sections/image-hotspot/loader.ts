import "server-only";
import type { WeaverseNextComponentLoaderArgs } from "@weaverse/hydrogen/next/server";
import { readJudgeMeRating } from "@/lib/storefront/reviews/judge-me";
import { readHotspotProduct } from "@/lib/storefront/shopify/collections";
import { readStorefrontLocale } from "@/lib/storefront/shopify/localization";
import { formatProductCard } from "@/lib/storefront/shopify/product-card";

export async function loadImageHotspotItem({
  data,
  context,
}: WeaverseNextComponentLoaderArgs) {
  let handle = (data as { product?: { handle?: unknown } } | undefined)?.product
    ?.handle;
  if (typeof handle !== "string" || !handle.trim()) return null;
  let market = await readStorefrontLocale(context?.searchParams);
  let product = await readHotspotProduct(handle.trim(), market);
  if (!product) return null;
  let card = formatProductCard(product, context?.i18n?.locale, market);
  return {
    ...card,
    rating: card.rating ?? (await readJudgeMeRating(product.id)),
  };
}
