import {
  buildProductSelectionSearchParams,
  getSelectedProductOptions,
  type StorefrontApi,
} from "@shopify/hydrogen";
import { tryParseUrl } from "@/lib/url";
import {
  finishImageKey,
  finishImageStem,
  isFinishOption,
} from "@/sections/featured-product/variant-gallery";
import type { PRODUCT_DETAIL_QUERY } from "./products";

type CatalogProduct = NonNullable<
  StorefrontApi.ResultOf<typeof PRODUCT_DETAIL_QUERY>["product"]
>;
type Variant = CatalogProduct["variants"]["nodes"][number];
type Option = Variant["selectedOptions"][number];
export type ProductImage = NonNullable<Variant["image"]>;

export type ProductDetail = ReturnType<typeof resolveProductDetail>;

function sameValue(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase();
}

function matches(variant: Variant, options: Option[]) {
  return options.every(({ name, value }) =>
    variant.selectedOptions.some(
      (option) => option.name === name && sameValue(option.value, value),
    ),
  );
}

export function selectionVariant(
  variants: Variant[],
  preferred: Variant | null,
  options: Option[],
) {
  if (preferred && matches(preferred, options)) return preferred;
  let candidates = variants.filter((variant) => matches(variant, options));
  return (
    candidates.find((variant) => variant.availableForSale) ??
    candidates[0] ??
    null
  );
}

function parseImage(image: ProductImage) {
  let url = tryParseUrl(image.url);
  if (url?.protocol === "https:" || url?.protocol === "http:") return url;
}

export function productGalleryImages(
  media: ProductImage[],
  variants: Variant[],
  selected: Variant | null,
  featured: ProductImage | null,
  finishOption?: { name: string; optionValues: { name: string }[] },
) {
  let images = new Map<string, ProductImage>();
  if (!finishOption || finishOption.optionValues.length < 2) {
    for (let image of media) {
      let url = parseImage(image);
      if (!url) continue;
      let key = url.origin + url.pathname;
      if (!images.has(key)) images.set(key, image);
    }
    if (images.size) return [...images.values()];
    if (featured && parseImage(featured)) return [featured];
    let assigned = variants.find(({ image }) => image && parseImage(image));
    return assigned?.image ? [assigned.image] : [];
  }

  let finishName = (variant: Variant) =>
    variant.selectedOptions
      .find(({ name }) => name === finishOption.name)
      ?.value.toLowerCase();
  let finish = selected && finishName(selected);
  if (!finish) return [];

  let featuredUrl = featured && parseImage(featured);
  let featuredKey = featuredUrl && featuredUrl.origin + featuredUrl.pathname;
  let owners = new Map<string, string | null>();
  let assigned = new Map<string, ProductImage>();
  for (let variant of variants) {
    let { image } = variant;
    let url = image && parseImage(image);
    let owner = finishName(variant);
    if (!image || !url || !owner) continue;
    let key = url.origin + url.pathname;
    // Shopify can return the product's featured image for a variant with no photo.
    if (key === featuredKey) continue;
    if (!owners.has(key)) owners.set(key, owner);
    else if (owners.get(key) !== owner) owners.set(key, null);
    if (owner === finish && !assigned.has(key)) assigned.set(key, image);
  }

  // Keep the Shopify association first, but never trust an image that Shopify
  // assigns to multiple finishes unless its catalog filename resolves it.
  for (let [key, image] of assigned) {
    if (owners.get(key) === finish) images.set(key, image);
  }
  let names = finishOption.optionValues
    .map(({ name }) => ({
      key: finishImageKey(name),
      name: name.toLowerCase(),
    }))
    .filter(({ key }) => key)
    .sort((a, b) => b.key.length - a.key.length);
  function addVerifiedImage(image: ProductImage) {
    let url = parseImage(image);
    if (!url) return;
    let key = url.origin + url.pathname;
    if (images.has(key)) return;
    let owner = owners.get(key);
    if (owner && owner !== finish) return;
    let stem = finishImageStem(url.pathname);
    let tagged = stem && names.find((name) => stem.endsWith(`-${name.key}`));
    if (
      owner === finish ||
      (tagged &&
        tagged.name === finish &&
        !names.some(({ key, name }) => key === tagged.key && name !== finish))
    ) {
      images.set(key, image);
    }
  }
  for (let image of media) addVerifiedImage(image);
  for (let image of assigned.values()) addVerifiedImage(image);
  if (featured) addVerifiedImage(featured);
  return [...images.values()];
}

export function productOptionHref(
  pathname: string,
  optionNames: string[],
  selectedOptions: Option[],
  search: URLSearchParams,
) {
  let params = buildProductSelectionSearchParams({
    base: search,
    optionNames,
    selectedOptions,
  });
  let query = params.toString();
  return pathname + (query ? `?${query}` : "");
}

export function resolveProductDetail(
  product: CatalogProduct,
  variants: Variant[],
  media: ProductImage[],
  search: URLSearchParams,
  pathname: string,
) {
  let optionNames = product.options.map(({ name }) => name);
  let requested = getSelectedProductOptions({
    allowedOptionNames: optionNames,
    searchParams: search,
  });
  let selected = selectionVariant(
    variants,
    product.selectedOrFirstAvailableVariant,
    requested,
  );
  let activeOptions = selected?.selectedOptions ?? requested;
  let collection = product.collections.nodes.find(({ onlineStoreUrl }) => {
    let url = onlineStoreUrl && tryParseUrl(onlineStoreUrl);
    return (
      url &&
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  });

  return {
    title: product.title,
    vendor: product.vendor,
    summary: product.summary,
    description: product.description,
    requiresSellingPlan: product.requiresSellingPlan,
    collection: collection?.onlineStoreUrl
      ? { title: collection.title, href: collection.onlineStoreUrl }
      : null,
    selected,
    images: productGalleryImages(
      media,
      variants,
      selected,
      product.featuredImage,
      product.options.find(({ name }) => isFinishOption(name)),
    ),
    options: product.options
      .filter(
        ({ name, optionValues }) =>
          !(
            name === "Title" &&
            optionValues.length === 1 &&
            optionValues[0]?.name === "Default Title"
          ),
      )
      .map(({ name, optionValues }) => ({
        name,
        values: optionValues.map(({ name: value, swatch }) => {
          let choice = { name, value };
          let target =
            selectionVariant(variants, selected, [
              ...activeOptions.filter((option) => option.name !== name),
              choice,
            ]) ?? selectionVariant(variants, null, [choice]);
          return {
            value,
            selected: activeOptions.some(
              (option) =>
                option.name === name && sameValue(option.value, value),
            ),
            available: target?.availableForSale ?? false,
            href: target
              ? productOptionHref(
                  pathname,
                  optionNames,
                  target.selectedOptions,
                  search,
                )
              : null,
            swatch: swatch
              ? {
                  color: swatch.color,
                  image: swatch.image?.previewImage?.url ?? null,
                }
              : null,
          };
        }),
      })),
  };
}
