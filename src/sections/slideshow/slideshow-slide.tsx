"use client";

import { useItemInstance, type WeaverseImage } from "@weaverse/hydrogen/next";
import { type CSSProperties, type ReactNode, useContext } from "react";
import { ResponsivePicture } from "@/components/responsive-picture";
import { cn } from "@/lib/cn";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { SlideshowButton } from "./blocks";
import { SLIDESHOW_CONTEXT, type SlideshowHeight } from "./context";
import { SLIDE_DEFAULTS, SLIDE_IMAGE, type SlidePosition } from "./schema";

const HEIGHT_VH = { small: 40, medium: 50, large: 70 };

// A landscape image covering a tall slide needs more source pixels than its
// visible viewport width. Use the slide's existing height presets for that hint.
function coverSizes(
  image: Pick<WeaverseImage, "width" | "height">,
  height: SlideshowHeight,
  centered: boolean,
) {
  if (!(image.width > 0 && image.height > 0)) return "100vw";
  let ratio = image.width / image.height;
  if (height !== "design-default")
    return `max(100vw, ${Math.round(HEIGHT_VH[height] * ratio)}vh)`;
  let desktop = `max(100vw, ${Math.round(720 * ratio)}px)`;
  return centered
    ? `(width < 768px) max(100vw, ${Math.round(469 * ratio)}px), ${desktop}`
    : desktop;
}

export default function SlideshowSlide({
  desktopImage,
  mobileImage,
  contentWidth = "design-default",
  verticalPadding = "design-default",
  contentPosition = "design-default",
  imagePosition = SLIDE_DEFAULTS.imagePosition,
  useDesignOverlay = SLIDE_DEFAULTS.useDesignOverlay,
  overlayOpacity = SLIDE_DEFAULTS.overlayOpacity,
  eyebrow,
  heading,
  description,
  buttonLabel,
  buttonUrl,
  useContentBlocks,
  children,
  className,
  ...rest
}: WeaverseElementProps & {
  desktopImage?: WeaverseImage;
  mobileImage?: WeaverseImage;
  contentWidth?: "design-default" | "full" | "stretch" | "fixed";
  verticalPadding?: "design-default" | "none" | "small" | "medium" | "large";
  contentPosition?: "design-default" | SlidePosition;
  imagePosition?: SlidePosition;
  useDesignOverlay?: boolean;
  overlayOpacity?: number;
  eyebrow?: string;
  heading?: string;
  description?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  useContentBlocks?: boolean;
  children?: ReactNode;
}) {
  let context = useContext(SLIDESHOW_CONTEXT);
  let savedChildren = useItemInstance()?.data.children;
  // The SDK falls back to childIds even for an explicit empty list.
  let blocks =
    Array.isArray(savedChildren) && savedChildren.length === 0
      ? null
      : children;
  let attrs = elementAttributes(rest);
  let id = attrs["data-wv-id"];
  let active = Boolean(id && context?.activeId === id);
  let first = Boolean(id && context?.firstId === id);
  let pending = Boolean(id && context?.pendingId === id);
  let showMedia =
    first ||
    active ||
    pending ||
    context?.studio ||
    (id && context?.visited?.has(id));
  let height = context?.height ?? "design-default";
  let centered = Boolean(context?.centered);
  let image = desktopImage?.url
    ? desktopImage
    : mobileImage?.url
      ? mobileImage
      : context?.studio
        ? SLIDE_IMAGE
        : undefined;
  let customLayout =
    contentWidth !== "design-default" ||
    verticalPadding !== "design-default" ||
    contentPosition !== "design-default";
  return (
    <div
      {...attrs}
      className={cn("soundx-slideshow-slide", className)}
      data-active={active}
      data-custom-layout={customLayout || undefined}
      data-content-width={contentWidth}
      data-vertical-padding={verticalPadding}
      data-content-position={contentPosition}
      style={
        useDesignOverlay === false
          ? ({ "--slide-overlay": `${overlayOpacity}%` } as CSSProperties)
          : undefined
      }
      aria-hidden={!active}
      inert={!active}
      hidden={!image?.url}
    >
      {image?.url && showMedia && (
        <ResponsivePicture
          src={image.url}
          mobileSrc={mobileImage?.url}
          width={image.width}
          mobileWidth={mobileImage?.width}
          sizes={coverSizes(image, height, centered)}
          mobileSizes={
            mobileImage?.url
              ? coverSizes(mobileImage, height, centered)
              : undefined
          }
          priority={first && context?.priority}
          eager={pending}
          onSettled={pending && id ? () => context?.activate(id) : undefined}
          alt={image.altText || ""}
          className="object-cover"
          pictureStyle={{ position: "absolute", inset: 0, display: "block" }}
          objectPosition={imagePosition}
        />
      )}
      <div className="soundx-slideshow-copy">
        {useContentBlocks === true ? (
          blocks
        ) : (
          <>
            {eyebrow && <p className="soundx-slideshow-eyebrow">{eyebrow}</p>}
            {heading && (
              <h2 className="soundx-slideshow-heading font-heading">
                {heading}
              </h2>
            )}
            {description && (
              <p className="soundx-slideshow-description">{description}</p>
            )}
            <SlideshowButton buttonLabel={buttonLabel} buttonUrl={buttonUrl} />
          </>
        )}
      </div>
    </div>
  );
}
export { slideshowSlideSchema as schema } from "./schema";
