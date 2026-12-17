import "server-only";

import { formatMoney } from "@shopify/hydrogen";
import type { WeaverseNextComponentLoaderArgs } from "@weaverse/hydrogen/next/server";
import { readJudgeMeRating } from "@/lib/storefront/reviews/judge-me";
import {
  readFeaturedProductPurchase,
  readFeaturedProductSpecifications,
} from "@/lib/storefront/shopify/featured-product";
import { readStorefrontLocale } from "@/lib/storefront/shopify/localization";
import {
  getMarketProductHref,
  readProductRating,
} from "@/lib/storefront/shopify/product-card";

type FeaturedProductData = {
  layout?: "purchase" | "specifications";
  product?: { handle?: unknown };
};

export async function loadFeaturedProduct({
  data,
  context,
}: WeaverseNextComponentLoaderArgs) {
  let settings = data as FeaturedProductData | undefined;
  let selection = settings?.product;
  let handle = selection?.handle;
  if (typeof handle !== "string" || !handle.trim()) return null;

  let locale = context?.i18n?.locale ?? "en-US";
  let market = await readStorefrontLocale(context?.searchParams);

  if (settings?.layout === "specifications") {
    let product = await readFeaturedProductSpecifications(handle.trim(), {
      locale: market,
    });
    if (!product) return null;

    return {
      layout: "specifications" as const,
      id: product.id,
      handle: product.handle,
      title: product.title,
      href: getMarketProductHref(product.handle, market),
      images: product.images.nodes.length
        ? product.images.nodes
        : product.featuredImage
          ? [product.featuredImage]
          : [],
      formattedPrice: formatMoney(product.priceRange.minVariantPrice, {
        locale,
      }).toString(),
      specifications: product.specifications,
      rating:
        readProductRating(product) ?? (await readJudgeMeRating(product.id)),
    };
  }

  let product = await readFeaturedProductPurchase(handle.trim(), market);
  if (!product) return null;

  let variants = product.variants.map((variant) => ({
    ...variant,
    formattedPrice: formatMoney(variant.price, { locale }).toString(),
    formattedCompareAtPrice:
      variant.compareAtPrice &&
      variant.compareAtPrice.currencyCode === variant.price.currencyCode &&
      Number(variant.compareAtPrice.amount) > Number(variant.price.amount)
        ? formatMoney(variant.compareAtPrice, { locale }).toString()
        : undefined,
  }));

  return {
    ...product,
    layout: "purchase" as const,
    href: getMarketProductHref(product.handle, market),
    images: product.images.nodes,
    variants,
    initialVariantId: (
      variants.find((variant) => variant.availableForSale) ?? variants[0]
    )?.id,
  };
}
