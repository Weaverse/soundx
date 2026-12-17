"use client";

import { useItemInstance, type WeaverseImage } from "@weaverse/hydrogen/next";
import Image from "next/image";
import Link from "@/components/storefront-link";
import {
  Children,
  type CSSProperties,
  isValidElement,
  type ReactNode,
  type Ref,
} from "react";

import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import { SectionAction } from "@/sections/section-action";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { CONTENT_GRID_BLOCK_TYPES } from "./schema";
import "./content-grid.css";

const LINK_CLASS =
  "font-sans text-ui-base-medium underline-offset-4 hover:underline";

export function ContentGridHeading({
  content,
  headingLevel,
  className,
  ref,
  ...rest
}: WeaverseElementProps & {
  content?: string;
  headingLevel?: string;
  ref?: Ref<HTMLHeadingElement>;
}) {
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h4",
  );
  return content ? (
    <Heading
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("font-heading", typography, className)}
    >
      {content}
    </Heading>
  ) : null;
}

export function ContentGridLink({
  label,
  url,
  className,
  ref,
  ...rest
}: WeaverseElementProps & {
  label?: string;
  url?: string;
  ref?: Ref<HTMLElement>;
}) {
  let studio = useItemInstance()?.weaverse.isDesignMode;
  let href = url?.trim();
  if (!label || (!href && !studio)) return null;

  let attributes = elementAttributes(rest);
  let classes = cn(LINK_CLASS, className);
  return href ? (
    <Link
      {...attributes}
      ref={ref as Ref<HTMLAnchorElement>}
      href={href}
      className={classes}
    >
      {label}
    </Link>
  ) : (
    <span {...attributes} ref={ref} className={classes}>
      {label}
    </span>
  );
}

type ContentGridProps = WeaverseElementProps & {
  contentWidth?: "design-default" | "full" | "stretch" | "fixed";
  verticalPadding?: "design-default" | "none" | "small" | "medium" | "large";
  useContentBlocks?: boolean;
  heading?: string;
  headingLevel?: string;
  linkLabel?: string;
  linkUrl?: string;
  enableZoom?: boolean;
  animationDuration?: number;
  showBanner?: boolean;
  bannerImage?: WeaverseImage;
  bannerAltText?: string;
  bannerImagePosition?: CSSProperties["objectPosition"];
  bannerOverlayOpacity?: number;
  bannerHeading?: string;
  bannerHeadingLevel?: string;
  bannerDescription?: string;
  bannerButtonLabel?: string;
  bannerButtonUrl?: string;
  children?: ReactNode;
};

export default function ContentGrid({
  contentWidth = "design-default",
  verticalPadding = "design-default",
  useContentBlocks = false,
  heading,
  headingLevel,
  linkLabel,
  linkUrl,
  enableZoom,
  animationDuration,
  showBanner,
  bannerImage,
  bannerAltText,
  bannerImagePosition = "center center",
  bannerOverlayOpacity = 0,
  bannerHeading,
  bannerHeadingLevel,
  bannerDescription,
  bannerButtonLabel,
  bannerButtonUrl,
  children,
  className,
  ...rest
}: ContentGridProps) {
  let instance = useItemInstance();
  let savedChildren = instance?.getSnapShot().children;
  let { tag: BannerHeading, typography: bannerTypography } = resolveHeading(
    bannerHeadingLevel,
    "h3",
    "text-heading-h5",
  );
  let headingBlock: ReactNode;
  let linkBlock: ReactNode;
  let renderedChildren =
    Array.isArray(savedChildren) && !savedChildren.length ? null : children;
  let tiles = instance
    ? Children.map(renderedChildren, (child) => {
        // SDK item references carry the ID of the live item they render.
        if (!isValidElement<{ id?: string }>(child) || !child.props.id) {
          return null;
        }
        switch (
          instance.weaverse.itemInstances.get(child.props.id)?.data.type
        ) {
          case CONTENT_GRID_BLOCK_TYPES.heading:
            headingBlock ??= child;
            return null;
          case CONTENT_GRID_BLOCK_TYPES.link:
            linkBlock ??= child;
            return null;
          case "content-grid-item":
            return child;
          default:
            return null;
        }
      })
    : renderedChildren;
  let duration =
    typeof animationDuration === "number" && Number.isFinite(animationDuration)
      ? Math.max(200, Math.min(1000, animationDuration))
      : undefined;

  return (
    <section
      {...elementAttributes(rest)}
      className={cn("soundx-content-grid", className)}
      data-zoom={enableZoom === true}
      data-banner={showBanner === true}
      data-vertical-padding={verticalPadding}
      style={
        {
          "--content-grid-duration":
            duration === undefined ? undefined : `${duration}ms`,
        } as CSSProperties
      }
    >
      <div
        className={cn(
          "soundx-content-grid-container",
          (contentWidth === "design-default" || contentWidth === "fixed") &&
            "max-w-page",
        )}
        data-content-width={contentWidth}
      >
        <div className="soundx-content-grid-layout">
          <header className="soundx-content-grid-heading">
            {useContentBlocks === true ? (
              <>
                {headingBlock}
                {linkBlock}
              </>
            ) : (
              <>
                <ContentGridHeading
                  content={heading}
                  headingLevel={headingLevel}
                />
                {linkLabel && (
                  <SectionAction href={linkUrl} textLink className={LINK_CLASS}>
                    {linkLabel}
                  </SectionAction>
                )}
              </>
            )}
          </header>
          {tiles}
          {showBanner && (
            <aside className="soundx-content-grid-banner">
              {bannerImage?.url && (
                <Image
                  src={bannerImage.url}
                  alt={bannerAltText?.trim() || bannerImage.altText || ""}
                  width={bannerImage.width}
                  height={bannerImage.height}
                  unoptimized
                  className="soundx-content-grid-banner-image"
                  style={{ objectPosition: bannerImagePosition }}
                />
              )}
              {bannerImage?.url && bannerOverlayOpacity > 0 && (
                <span
                  aria-hidden="true"
                  className="soundx-content-grid-overlay"
                  style={{ opacity: bannerOverlayOpacity / 100 }}
                />
              )}
              <div className="soundx-content-grid-banner-content">
                {bannerHeading && (
                  <BannerHeading
                    className={cn("font-heading", bannerTypography)}
                  >
                    {bannerHeading}
                  </BannerHeading>
                )}
                {bannerDescription && (
                  <p className="font-sans text-ui-base">{bannerDescription}</p>
                )}
                {bannerButtonLabel && (
                  <SectionAction
                    href={bannerButtonUrl}
                    className="soundx-content-grid-banner-action"
                    showInactive
                  >
                    {bannerButtonLabel}
                  </SectionAction>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}

export { schema } from "./schema";
