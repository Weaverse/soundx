import type { WeaverseImage } from "@weaverse/hydrogen/next";
import type { CSSProperties } from "react";
import { ResponsivePicture } from "@/components/responsive-picture";
import Link from "@/components/storefront-link";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";

type ContentGridItemProps = WeaverseElementProps & {
  image?: WeaverseImage;
  mobileImage?: WeaverseImage;
  altText?: string;
  imagePosition?: CSSProperties["objectPosition"];
  overlayOpacity?: number;
  heading?: string;
  headingLevel?: string;
  textColor?: string;
  linkUrl?: string;
};

export default function ContentGridItem({
  image,
  mobileImage,
  altText,
  imagePosition = "center center",
  overlayOpacity = 0,
  heading,
  headingLevel,
  textColor,
  linkUrl,
  className,
  ...rest
}: ContentGridItemProps) {
  let fallbackImage = image?.url ? image : mobileImage;
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h3",
    "text-heading-h4",
  );
  let content = (
    <>
      {fallbackImage?.url && (
        <ResponsivePicture
          src={fallbackImage.url}
          mobileSrc={mobileImage?.url}
          mobileMedia="(width < 1024px)"
          sizes="(width >= 1024px) 64vw, (width >= 768px) 50vw, 100vw"
          alt={altText?.trim() || fallbackImage.altText || ""}
          className="soundx-content-grid-item-image object-cover"
          pictureStyle={{ position: "absolute", inset: 0, display: "block" }}
          objectPosition={imagePosition}
        />
      )}
      {fallbackImage?.url && overlayOpacity > 0 && (
        <span
          aria-hidden="true"
          className="soundx-content-grid-overlay"
          style={{ opacity: overlayOpacity / 100 }}
        />
      )}
      {heading && (
        <Heading
          className={cn(
            "soundx-content-grid-item-heading font-heading",
            typography,
          )}
          style={{ color: textColor?.trim() || undefined }}
        >
          {heading}
        </Heading>
      )}
    </>
  );
  let attributes = elementAttributes(rest);
  let classes = cn("soundx-content-grid-item", className);

  return linkUrl ? (
    <Link
      {...attributes}
      href={linkUrl}
      className={classes}
      aria-label={heading || altText || fallbackImage?.altText || undefined}
    >
      {content}
    </Link>
  ) : (
    <div {...attributes} className={classes}>
      {content}
    </div>
  );
}

export { contentGridItemSchema as schema } from "./schema";
