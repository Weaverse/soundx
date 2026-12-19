import "server-only";

import { formatMoney } from "@shopify/hydrogen";
import type { WeaverseNextComponentLoaderArgs } from "@weaverse/hydrogen/next/server";
import { readCollectionListItem } from "@/lib/storefront/shopify/collections";
import { readStorefrontLocale } from "@/lib/storefront/shopify/localization";
import { getMarketProductHref } from "@/lib/storefront/shopify/product-card";
import { readComparisonProduct } from "@/lib/storefront/shopify/products";

export async function loadComparison({
  data,
}: WeaverseNextComponentLoaderArgs) {
  let handle = (data as { collection?: { handle?: unknown } } | undefined)
    ?.collection?.handle;

  if (typeof handle !== "string" || !handle.trim()) return null;

  let collection = await readCollectionListItem(handle.trim());
  return collection
    ? {
        collectionHref:
          collection.href ||
          `/collections/${encodeURIComponent(handle.trim())}`,
      }
    : null;
}

export async function loadComparisonProduct({
  data,
  context,
}: WeaverseNextComponentLoaderArgs) {
  let handle = (data as { product?: { handle?: unknown } } | undefined)?.product
    ?.handle;

  if (typeof handle !== "string" || !handle.trim()) return null;

  let market = await readStorefrontLocale(context?.searchParams);
  let product = await readComparisonProduct(handle.trim(), market);
  if (!product) return null;

  let colorOption =
    product.options.find(({ name }) =>
      /^(colou?r|màu(?: sắc)?)$/iu.test(name.trim()),
    ) ??
    product.options.find(({ name }) => name.trim().toLowerCase() === "finish");

  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    href: getMarketProductHref(product.handle, market),
    image: product.featuredImage,
    price: formatMoney(product.priceRange.minVariantPrice, {
      locale: context?.i18n?.locale ?? "en-US",
    }).toString(),
    metafields: product.metafields.filter((field) => field !== null),
    colors: (colorOption?.optionValues ?? []).map((option) => ({
      label: option.name,
      variantImage: option.firstSelectableVariant?.image,
      color: option.swatch?.color ?? undefined,
      image:
        option.swatch?.image?.__typename === "MediaImage"
          ? option.swatch.image.image
          : option.firstSelectableVariant?.image,
    })),
  };
}
