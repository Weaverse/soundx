import { storefrontImageUrl } from "@/lib/storefront/image";

import type { ContentWidth } from "./schema";

const IMAGE_WIDTHS = [384, 480, 640, 750, 960, 1200, 1480, 1920, 2560];

function heroSizes(contentWidth: ContentWidth | undefined, pageWidth: number) {
  // Match the card width after subtracting the responsive section gutters.
  if (contentWidth === "full-width") {
    return "(min-width: 1024px) calc(100vw - 64px), calc(100vw - 48px)";
  }

  function size(gutter: number) {
    let max =
      contentWidth === "fixed"
        ? pageWidth - gutter
        : Math.min(pageWidth, 1480 - gutter);
    return `min(calc(100vw - ${gutter}px), ${max}px)`;
  }

  return `(min-width: 1024px) ${size(80)}, (min-width: 768px) ${size(48)}, ${size(40)}`;
}

export function collectionHeroImageSources(
  url: string,
  width: number | null | undefined,
  contentWidth: ContentWidth | undefined,
  pageWidth: number | undefined,
) {
  let maxWidth = IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1];
  if (typeof width === "number" && Number.isFinite(width) && width >= 1) {
    maxWidth = Math.min(maxWidth, Math.floor(width));
  }
  let src = storefrontImageUrl(url, Math.min(maxWidth, 1480));
  let firstWidth = IMAGE_WIDTHS[0];
  // Third-party URLs are passed through unchanged by the Storefront helper.
  if (maxWidth <= firstWidth || storefrontImageUrl(url, firstWidth) === src) {
    return { src };
  }

  let widths = IMAGE_WIDTHS.filter((candidate) => candidate < maxWidth);
  widths.push(maxWidth);
  let safePageWidth =
    typeof pageWidth === "number" && Number.isFinite(pageWidth)
      ? Math.min(2000, Math.max(1000, pageWidth))
      : 1400;
  return {
    src,
    srcSet: widths
      .map((candidate) => `${storefrontImageUrl(url, candidate)} ${candidate}w`)
      .join(", "),
    sizes: heroSizes(contentWidth, safePageWidth),
  };
}
