import {
  useItemInstance,
  useStudioSelection,
  type WeaverseImage,
} from "@weaverse/hydrogen/next";
import Image from "next/image";
import {
  Children,
  type CSSProperties,
  isValidElement,
  type ReactNode,
  type Ref,
  useContext,
} from "react";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { SliderAction } from "./action";
import { PRODUCT_SLIDER_CARD_SETTINGS } from "./product";
import {
  PRODUCT_SLIDER_CAROUSEL_DEFAULTS,
  PRODUCT_SLIDER_DEFAULTS,
} from "./schema";

const DEFAULT_GRADIENT_IMAGE =
  "/sections/collection-showcase/banner-diamond.webp";

type BannerProps = WeaverseElementProps & {
  image?: Partial<WeaverseImage> | null;
  altText?: string;
  textColor?: string;
  overlay?: number | null;
  backgroundColor?: string;
  bannerHeading?: string;
  bannerHeadingLevel?: string;
  bannerDescription?: string;
  shopLabel?: string;
  shopUrl?: string;
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
};

export function ProductSliderBanner({
  image,
  altText,
  textColor,
  overlay,
  backgroundColor = PRODUCT_SLIDER_CAROUSEL_DEFAULTS.backgroundColor,
  bannerHeading = PRODUCT_SLIDER_CAROUSEL_DEFAULTS.bannerHeading,
  bannerHeadingLevel,
  bannerDescription = PRODUCT_SLIDER_CAROUSEL_DEFAULTS.bannerDescription,
  shopLabel = PRODUCT_SLIDER_CAROUSEL_DEFAULTS.shopLabel,
  shopUrl,
  children,
  className,
  ref,
  ...rest
}: BannerProps) {
  let instance = useItemInstance();
  let { carousel, studio } = useContext(PRODUCT_SLIDER_CARD_SETTINGS);
  let { selectedItemId } = useStudioSelection();
  let media: Partial<WeaverseImage> | null | undefined =
    image === undefined && !carousel ? PRODUCT_SLIDER_DEFAULTS.image : image;
  let solid =
    carousel && backgroundColor?.trim() ? backgroundColor.trim() : undefined;
  let defaultGradient = carousel && !media?.url && !solid;
  let overlayPercent = carousel
    ? (overlay ??
      (defaultGradient ? PRODUCT_SLIDER_CAROUSEL_DEFAULTS.gradientOverlay : 0))
    : overlay === undefined
      ? PRODUCT_SLIDER_DEFAULTS.overlay
      : (overlay ?? 0);
  let opacity = Math.min(100, Math.max(0, overlayPercent)) / 100;
  let defaultColor = carousel
    ? "var(--color-text-inverse)"
    : PRODUCT_SLIDER_DEFAULTS.textColor;
  let blocks = instance?.data.children?.length === 0 ? undefined : children;
  // Existing Pager text blocks can still be selected from the Studio outline.
  let selectedBlock =
    carousel && studio && selectedItemId
      ? Children.toArray(blocks).find((node) => {
          if (
            !isValidElement<{ id: string }>(node) ||
            node.props.id !== selectedItemId
          ) {
            return false;
          }
          let data = instance?.weaverse.itemInstances.get(selectedItemId)?.data;
          return (
            data && !data.__hidden && !data.deletedAt && data.deleted !== true
          );
        })
      : undefined;
  let { tag: Heading, typography } = resolveHeading(
    bannerHeadingLevel,
    "h3",
    "text-heading-h5",
  );
  let artworkUrl = defaultGradient ? DEFAULT_GRADIENT_IMAGE : media?.url;
  let artwork = artworkUrl && (
    <Image
      src={artworkUrl}
      alt={defaultGradient ? "" : altText?.trim() || media?.altText || ""}
      fill
      unoptimized
      sizes={
        carousel
          ? "(min-width: 1024px) 30vw, (min-width: 768px) 65vw, 100vw"
          : "(min-width: 768px) 50vw, 100vw"
      }
      className={cn(
        "soundx-product-slider-banner-image",
        defaultGradient ? "object-fill" : "object-cover",
      )}
    />
  );
  return (
    <div
      {...elementAttributes(rest)}
      className={cn("soundx-product-slider-banner", className)}
      data-background={
        carousel
          ? media?.url
            ? "image"
            : solid
              ? "solid"
              : "gradient"
          : undefined
      }
      ref={ref}
      style={
        {
          color: textColor?.trim() || defaultColor,
          backgroundColor: solid,
          "--product-slider-overlay": opacity,
        } as CSSProperties
      }
    >
      {artwork}
      {carousel ? (
        <div className="soundx-product-slider-banner-copy">
          {selectedBlock}
          {bannerHeading?.trim() && (
            <Heading className={cn("font-heading", typography)}>
              {bannerHeading}
            </Heading>
          )}
          <div className="soundx-product-slider-banner-detail">
            {bannerDescription?.trim() && (
              <p className="font-sans text-ui-base">{bannerDescription}</p>
            )}
            <SliderAction label={shopLabel} url={shopUrl} />
          </div>
        </div>
      ) : (
        blocks
      )}
    </div>
  );
}

type BannerTextProps = WeaverseElementProps & {
  text?: string;
  ref?: Ref<HTMLParagraphElement>;
};

export function ProductSliderEyebrow({
  text,
  className,
  ref,
  ...rest
}: BannerTextProps) {
  return (
    <p
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "soundx-product-slider-eyebrow font-sans text-ui-base-medium",
        className,
      )}
    >
      {text}
    </p>
  );
}

type BannerHeadingProps = WeaverseElementProps & {
  text?: string;
  headingLevel?: string;
  ref?: Ref<HTMLHeadingElement>;
};

export function ProductSliderHeading({
  text,
  headingLevel,
  className,
  ref,
  ...rest
}: BannerHeadingProps) {
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h5 md:text-heading-h4",
  );
  return (
    <Heading
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "soundx-product-slider-heading font-heading",
        typography,
        className,
      )}
    >
      {text}
    </Heading>
  );
}
