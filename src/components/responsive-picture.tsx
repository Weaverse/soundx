import { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import { isStorefrontImage, storefrontImageUrl } from "@/lib/storefront/image";

function imageProps(
  src: string,
  sizes: string,
  alt: string,
  priority: boolean,
  eager: boolean,
  maxLocalWidth?: number,
) {
  let shopify = isStorefrontImage(src);
  let local = /^\/(?![\\/])[^?#]+\.(?:avif|gif|jpe?g|png|webp)(?:[?#]|$)/i.test(
    src,
  );
  let { props } = getImageProps({
    src,
    sizes,
    alt,
    fill: true,
    loading: priority || eager ? "eager" : "lazy",
    fetchPriority: priority ? "high" : undefined,
    unoptimized: !local && !shopify,
    loader: shopify
      ? ({ src, width }) => storefrontImageUrl(src, width)
      : undefined,
  });
  if (local && maxLocalWidth && maxLocalWidth > 0 && props.srcSet) {
    // Next never enlarges the original. Keep the first full-size candidate
    // with its real width instead of advertising larger duplicate URLs.
    for (let candidate of props.srcSet.matchAll(/(\S+) (\d+)w(?:, |$)/g)) {
      if (Number(candidate[2]) < maxLocalWidth) continue;
      props.src = candidate[1];
      props.srcSet = `${props.srcSet.slice(0, candidate.index)}${props.src} ${maxLocalWidth}w`;
      break;
    }
  }
  return props;
}

type ResponsivePictureProps = {
  src: string;
  mobileSrc?: string;
  mobileMedia?: string;
  mobileSizes?: string;
  width?: number;
  mobileWidth?: number;
  sizes: string;
  alt: string;
  priority?: boolean;
  eager?: boolean;
  onSettled?: () => void;
  className?: string;
  pictureStyle?: CSSProperties;
  objectPosition?: CSSProperties["objectPosition"];
};

export function ResponsivePicture({
  src,
  mobileSrc,
  mobileMedia = "(width < 768px)",
  mobileSizes,
  width,
  mobileWidth,
  sizes,
  alt,
  priority = false,
  eager = false,
  onSettled,
  className,
  pictureStyle,
  objectPosition,
}: ResponsivePictureProps) {
  let image = imageProps(src, sizes, alt, priority, eager, width);
  let mobile =
    mobileSrc && mobileSrc !== src
      ? imageProps(
          mobileSrc,
          mobileSizes ?? sizes,
          alt,
          false,
          false,
          mobileWidth,
        )
      : undefined;

  return (
    <picture style={pictureStyle}>
      {mobile && (
        <source
          media={mobileMedia}
          srcSet={mobile.srcSet ?? mobile.src}
          sizes={mobile.srcSet ? mobile.sizes : undefined}
        />
      )}
      {/* getImageProps keeps the picture sources and fallback on the same pipeline. */}
      <img
        {...image}
        alt={alt}
        className={className}
        onLoad={onSettled}
        onError={onSettled}
        style={{ ...image.style, objectPosition }}
      />
    </picture>
  );
}
