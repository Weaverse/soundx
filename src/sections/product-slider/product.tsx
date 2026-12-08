import { createContext, type Ref, useContext, useState } from "react";
import {
  ProductCard,
  type ProductCardProps,
} from "@/components/ui/product-card";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { storefrontImageUrl } from "@/lib/storefront/image";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import type { SliderProduct } from "./loader";
import { PRODUCT_SLIDER_DEFAULTS } from "./schema";

type CardSettings = {
  carousel?: boolean;
  showcaseHover?: boolean;
  studio?: boolean;
  productHeadingLevel?: string;
  reviewCountColor?: string;
  availabilityColor?: string;
  badgeLabel?: string;
};

export const PRODUCT_SLIDER_CARD_SETTINGS = createContext<CardSettings>({});

type ProductProps = WeaverseElementProps & {
  loaderData?: SliderProduct | null;
  product?: { handle?: string } | null;
  ref?: Ref<HTMLDivElement>;
};

function useSliderCardSettings() {
  let {
    productHeadingLevel,
    reviewCountColor = PRODUCT_SLIDER_DEFAULTS.reviewCountColor,
    availabilityColor = PRODUCT_SLIDER_DEFAULTS.availabilityColor,
  } = useContext(PRODUCT_SLIDER_CARD_SETTINGS);
  let { tag, typography } = resolveHeading(
    productHeadingLevel,
    "h3",
    "font-body text-body-semibold",
  );
  return {
    titleAs: tag,
    titleTypography:
      typography === "font-body text-body-semibold"
        ? typography
        : cn("font-heading", typography),
    reviewCountColor:
      reviewCountColor?.trim() || PRODUCT_SLIDER_DEFAULTS.reviewCountColor,
    availabilityColor:
      availabilityColor?.trim() || PRODUCT_SLIDER_DEFAULTS.availabilityColor,
  };
}

export function ProductSliderProduct({
  loaderData,
  product,
  className,
  ref,
  ...rest
}: ProductProps) {
  let { studio } = useContext(PRODUCT_SLIDER_CARD_SETTINGS);
  let settings = useSliderCardSettings();
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("soundx-product-slider-card", className)}
    >
      {loaderData ? (
        <SliderCard
          key={loaderData.id}
          product={loaderData}
          settings={settings}
        />
      ) : studio &&
        (typeof product?.handle !== "string" || !product.handle.trim()) ? (
        <ProductCard
          {...settings}
          title={STATIC_CONTENT.productSlider.previewTitle}
          brand={STATIC_CONTENT.productSlider.previewBrand}
          image={{
            src: "/sections/image-hotspot/speaker.png",
            alt: "",
            unoptimized: true,
          }}
          price=""
        />
      ) : null}
    </div>
  );
}

export function ProductSliderCollectionCard({
  product,
}: {
  product: SliderProduct;
}) {
  let settings = useSliderCardSettings();
  return (
    <div className="soundx-product-slider-card">
      <SliderCard product={product} settings={settings} carousel />
    </div>
  );
}

function SliderCard({
  product,
  settings,
  carousel,
}: {
  product: SliderProduct;
  carousel?: boolean;
  settings: Pick<
    ProductCardProps,
    "titleAs" | "titleTypography" | "reviewCountColor" | "availabilityColor"
  >;
}) {
  let [color, setColor] = useState<string>();
  let { badgeLabel, showcaseHover } = useContext(PRODUCT_SLIDER_CARD_SETTINGS);
  let label = carousel ? badgeLabel : STATIC_CONTENT.productSlider.bestSeller;
  let selected =
    product.colors?.find((value) => value.label === color) ??
    (carousel ? undefined : product.colors?.[0]);
  let variant = selected?.variant;
  let compareAtPrice = variant
    ? variant.compareAtPrice
    : carousel
      ? product.compareAtPrice
      : product.formattedCompareAtPrice;
  let image = variant?.image ?? product.featuredImage;
  let hoverSrc: string | undefined;
  if (showcaseHover && image) {
    let imageSrc = storefrontImageUrl(image.url, 720);
    let finishes = product.colors ?? [];
    // Match the featured image to a Finish without selecting its swatch.
    let matchingFinishes = selected
      ? [selected]
      : finishes.filter(({ variant }) => variant.image?.url === image.url);
    let gallery =
      matchingFinishes.length === 1
        ? matchingFinishes[0].variant.gallery
        : finishes.length === 0
          ? product.images
          : undefined;
    hoverSrc = gallery
      ?.map(({ url }) => storefrontImageUrl(url, 720))
      .find(
        (src) =>
          src !== imageSrc &&
          !finishes.some(
            ({ variant }) =>
              variant.image &&
              storefrontImageUrl(variant.image.url, 720) === src,
          ),
      );
  }
  let available = variant?.availableForSale ?? product.availableForSale;
  let quantity = variant
    ? variant.quantityAvailable
    : product.quantityAvailable;
  let stock = STATIC_CONTENT.collection;

  return (
    <ProductCard
      {...settings}
      href={product.href}
      title={product.title}
      brand={product.vendor}
      image={
        image
          ? {
              src: storefrontImageUrl(image.url, 720),
              alt: image.altText || product.title,
              unoptimized: true,
            }
          : null
      }
      hoverImage={
        hoverSrc ? { src: hoverSrc, alt: "", unoptimized: true } : undefined
      }
      zoomOnHover={Boolean(showcaseHover && image && !hoverSrc)}
      imageTransitionKey={color === undefined ? undefined : variant?.id}
      price={variant?.price ?? product.formattedPrice}
      compareAtPrice={compareAtPrice}
      priceClassName={
        carousel && compareAtPrice
          ? "soundx-product-slider-sale-price"
          : undefined
      }
      badges={
        product.bestSeller && label
          ? [
              {
                label,
                variant: "custom",
                backgroundColor: "var(--color-primary-background)",
                textColor: "var(--color-text-inverse)",
              },
            ]
          : undefined
      }
      rating={product.rating}
      swatches={product.colors?.map((value) => ({
        label: value.label,
        color: value.color,
        image: value.swatchImage
          ? storefrontImageUrl(value.swatchImage, 80)
          : !value.color && value.variant.image
            ? storefrontImageUrl(value.variant.image.url, 80)
            : undefined,
        selected: selected?.label === value.label,
      }))}
      onSwatchSelect={setColor}
      availabilityLabel={
        available
          ? quantity != null && quantity > 0
            ? stock.availableQuantity(quantity)
            : stock.available
          : stock.unavailable
      }
    />
  );
}
