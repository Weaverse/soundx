import "server-only";

import { formatMoney } from "@shopify/hydrogen";
import type { WeaverseNextComponentLoaderArgs } from "@weaverse/hydrogen/next/server";
import { hasRecommendationBestSellerTag } from "@/lib/storefront/recommendation-badge";
import { readJudgeMeAggregate } from "@/lib/storefront/reviews/judge-me";
import { readShowcaseFirstPages } from "@/lib/storefront/shopify/collection-showcase";
import { readProductSliderProduct } from "@/lib/storefront/shopify/collections";
import { readStorefrontLocale } from "@/lib/storefront/shopify/localization";
import { formatProductCard } from "@/lib/storefront/shopify/product-card";
import type { ListingSlice } from "@/sections/main-collection/data-context";
import { sliderCollectionHandle } from "./schema";

export type SliderCollection = { handle: string } & (
  | ({ status: "ready"; ranked: ListingSlice } & ListingSlice)
  | { status: "unavailable" }
);

type CollectionSettings = {
  layout?: unknown;
  collection?: { handle?: unknown } | null;
};

export async function loadProductSlider(
  args: WeaverseNextComponentLoaderArgs,
): Promise<SliderCollection | null> {
  let settings = args.data as CollectionSettings | undefined;
  return settings?.layout === "carousel" ? loadCollectionShowcase(args) : null;
}

export async function loadCollectionShowcase({
  data,
  context,
}: WeaverseNextComponentLoaderArgs): Promise<SliderCollection | null> {
  let handle = sliderCollectionHandle(
    (data as CollectionSettings | undefined)?.collection,
  );
  if (!handle) return null;

  try {
    let market = await readStorefrontLocale(context?.searchParams);
    let pages = await readShowcaseFirstPages(handle, market);
    if (pages) return { status: "ready", handle, ...pages };
  } catch {
    // Keep the authored header and banner visible during catalog failures.
  }
  return { status: "unavailable", handle };
}

type CardImage = {
  url: string;
  altText?: string | null;
};

export type SliderProduct = {
  id: string;
  href: string;
  title: string;
  vendor: string;
  availableForSale: boolean;
  quantityAvailable?: number | null;
  featuredImage?: CardImage | null;
  images?: CardImage[];
  formattedPrice: string;
  compareAtPrice?: string;
  formattedCompareAtPrice?: string;
  rating?: { value: number; count?: number };
  bestSeller: boolean;
  colors?: {
    label: string;
    color?: string;
    swatchImage?: string;
    variant: {
      id: string;
      image?: CardImage | null;
      gallery?: CardImage[];
      availableForSale: boolean;
      quantityAvailable?: number | null;
      price: string;
      compareAtPrice?: string;
    };
  }[];
};

export async function loadProductSliderProduct({
  data,
  context,
}: WeaverseNextComponentLoaderArgs): Promise<SliderProduct | null> {
  let handle = (data as { product?: { handle?: unknown } } | undefined)?.product
    ?.handle;
  if (typeof handle !== "string" || !handle.trim()) return null;

  try {
    let market = await readStorefrontLocale(context?.searchParams);
    let product = await readProductSliderProduct(handle.trim(), market);
    if (!product) return null;
    let locale = context?.i18n?.locale;
    let card = formatProductCard(product, locale, market);
    let variant = product.variants.nodes[0];
    let compareAt = variant?.compareAtPrice;
    let formattedCompareAtPrice =
      !card.colors?.length &&
      product.variants.nodes.length === 1 &&
      compareAt &&
      compareAt.currencyCode === variant.price.currencyCode &&
      Number(compareAt.amount) > Number(variant.price.amount)
        ? formatMoney(compareAt, { locale: locale ?? "en-US" }).toString()
        : undefined;

    return {
      ...card,
      rating: card.rating ?? (await readJudgeMeAggregate(product.id)),
      formattedCompareAtPrice,
      bestSeller: hasRecommendationBestSellerTag(product.tags),
    };
  } catch {
    return null;
  }
}
