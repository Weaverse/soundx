import "server-only";

import { formatMoney, type ShopifyLocale } from "@shopify/hydrogen";
import { tryParseUrl } from "@/lib/url";
import type { readCollectionProducts } from "./collections";

type CollectionProduct = Omit<
  NonNullable<
    Awaited<ReturnType<typeof readCollectionProducts>>
  >["products"][number],
  "tags"
> & { tags?: readonly string[] };

export function getProductHref(handle: string) {
  return `/products/${encodeURIComponent(handle)}`;
}

export function getMarketProductHref(handle: string, market?: ShopifyLocale) {
  let href = getProductHref(handle);
  if (!market) return href;
  let query = new URLSearchParams({
    country: market.country,
    language: market.language,
  });
  return `${href}?${query}`;
}

export function formatListingProductCard(
  product: CollectionProduct,
  locale?: ShopifyLocale,
) {
  let card = formatProductCard(product);
  let url = tryParseUrl(product.onlineStoreUrl ?? "");
  let onlineUrl =
    url && ["https:", "http:"].includes(url.protocol) ? url : null;
  let search = onlineUrl?.search ?? "";
  if (locale) {
    let params = new URLSearchParams(search);
    params.set("country", locale.country);
    params.set("language", locale.language);
    search = `?${params}`;
  }
  card.href += search + (onlineUrl?.hash ?? "");
  return card;
}

function imageFinishKey(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function readFinishImages(
  images: CollectionProduct["images"]["nodes"],
  label: string,
) {
  let suffix = `-${imageFinishKey(label)}-angle-`;
  return images.filter(({ url }) => {
    let filename = tryParseUrl(url)?.pathname.split("/").at(-1) ?? "";
    let index = filename.toLowerCase().lastIndexOf(suffix);
    return (
      index >= 0 &&
      /^\d+\.[a-z0-9]+$/i.test(filename.slice(index + suffix.length))
    );
  });
}

export function readProductRating(
  product: Pick<CollectionProduct, "rating" | "ratingCount">,
) {
  let count = Number(product.ratingCount?.value);
  if (!Number.isSafeInteger(count) || count <= 0 || !product.rating?.value) {
    return undefined;
  }

  try {
    let rating = JSON.parse(product.rating.value) as {
      value?: string | number;
      scale_max?: string | number;
    } | null;
    let value = Number(rating?.value);
    let max = Number(rating?.scale_max ?? 5);
    if (Number.isFinite(value) && max > 0 && value >= 0 && value <= max) {
      return { value: (value / max) * 5, count };
    }
  } catch {
    // Review apps may leave legacy or incomplete aggregates.
  }
  return undefined;
}

export function formatProductCard(
  product: CollectionProduct,
  locale?: string,
  market?: ShopifyLocale,
) {
  let formatPrice = (
    price: CollectionProduct["priceRange"]["minVariantPrice"],
  ) => formatMoney(price, { locale: locale ?? "en-US" }).toString();
  let colorOption =
    product.options.find(({ name }) =>
      /^(colou?r|màu(?: sắc)?)$/iu.test(name.trim()),
    ) ??
    product.options.find(({ name }) => name.trim().toLowerCase() === "finish");
  let variants = product.variants.nodes;
  let minPrice = product.priceRange.minVariantPrice;
  let minPriceVariant = variants.find(
    ({ price }) =>
      Number(price.amount) === Number(minPrice.amount) &&
      price.currencyCode === minPrice.currencyCode,
  );
  let salePrice = minPriceVariant?.compareAtPrice;
  let compareAtPrice =
    salePrice &&
    salePrice.currencyCode === minPrice.currencyCode &&
    Number(salePrice.amount) > Number(minPrice.amount)
      ? formatPrice(salePrice)
      : undefined;
  let images = product.images.nodes;
  let finishImagesByLabel = new Map<string, typeof images>();
  let genericImages = images;
  let finishLabels = (colorOption?.optionValues ?? [])
    .map(({ name }) => name)
    .sort((a, b) => imageFinishKey(b).length - imageFinishKey(a).length);
  for (let label of finishLabels) {
    let matches = readFinishImages(genericImages, label);
    finishImagesByLabel.set(label, matches);
    genericImages = genericImages.filter((image) => !matches.includes(image));
  }

  return {
    id: product.id,
    href: getMarketProductHref(product.handle, market),
    title: product.title,
    vendor: product.vendor,
    availableForSale: product.availableForSale,
    quantityAvailable: product.totalInventory,
    featuredImage: product.featuredImage,
    images: product.images.nodes.slice(0, 3),
    formattedPrice: formatPrice(minPrice),
    ...(compareAtPrice === undefined ? {} : { compareAtPrice }),
    bestSeller:
      product.tags?.some((tag) => /^best[\s_-]+seller$/i.test(tag.trim())) ??
      false,
    rating: readProductRating(product),
    sizes: product.options
      .find(({ name }) => /^(size|kích cỡ|kích thước)$/iu.test(name.trim()))
      ?.optionValues.map(({ name }) => name),
    colors: colorOption?.optionValues.flatMap(
      ({ name, swatch, firstSelectableVariant }) => {
        let variant =
          variants.find(
            (entry) =>
              entry.availableForSale &&
              entry.selectedOptions.some(
                (option) =>
                  option.name === colorOption.name && option.value === name,
              ),
          ) ?? firstSelectableVariant;
        if (!variant) return [];
        let finishImages = finishImagesByLabel.get(name) ?? [];
        let image =
          finishImages.find((entry) => entry.url === variant.image?.url) ??
          finishImages[0] ??
          variant.image ??
          product.featuredImage;

        return [
          {
            label: name,
            color: swatch?.color ?? undefined,
            swatchImage:
              swatch?.image?.__typename === "MediaImage"
                ? swatch.image.image?.url
                : undefined,
            variant: {
              id: variant.id,
              image,
              gallery: [...finishImages, ...genericImages]
                .filter((entry) => entry.url !== image?.url)
                .slice(0, 2),
              selectedOptions: variant.selectedOptions,
              availableForSale: variant.availableForSale,
              quantityAvailable: variant.quantityAvailable,
              price: formatPrice(variant.price),
              compareAtPrice:
                variant.compareAtPrice &&
                variant.compareAtPrice.currencyCode ===
                  variant.price.currencyCode &&
                Number(variant.compareAtPrice.amount) >
                  Number(variant.price.amount)
                  ? formatPrice(variant.compareAtPrice)
                  : undefined,
            },
          },
        ];
      },
    ),
  };
}
