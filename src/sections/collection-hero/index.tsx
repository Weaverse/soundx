import { useThemeSettings, useTranslation } from "@weaverse/hydrogen/next";
import { type Ref, useContext } from "react";

import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import { MAIN_COLLECTION_CONTEXT } from "@/sections/main-collection/data-context";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";

import {
  COLLECTION_HERO_CONTEXT,
  type CollectionHeroData,
} from "./data-context";
import { collectionHeroImageSources } from "./image";
import {
  COLLECTION_HERO_DEFAULTS,
  type ContentPosition,
  type ContentWidth,
} from "./schema";
import "./collection-hero.css";

type HeroImage = NonNullable<CollectionHeroData["image"]>;

type CollectionHeroProps = WeaverseElementProps & {
  label?: string;
  catalogHeading?: string;
  catalogDescription?: string;
  headingLevel?: string;
  image?: HeroImage | null;
  imagePosition?: `${"top" | "center" | "bottom"} ${"left" | "center" | "right"}`;
  contentWidth?: ContentWidth;
  contentPosition?: ContentPosition;
  roundedCorners?: boolean;
  cornerRadius?: number;
  ref?: Ref<HTMLElement>;
};

export default function CollectionHero({
  label,
  catalogHeading = COLLECTION_HERO_DEFAULTS.catalogHeading,
  catalogDescription = COLLECTION_HERO_DEFAULTS.catalogDescription,
  headingLevel,
  image,
  imagePosition = COLLECTION_HERO_DEFAULTS.imagePosition,
  contentWidth,
  contentPosition,
  roundedCorners,
  cornerRadius,
  className,
  ref,
  ...rest
}: CollectionHeroProps) {
  let collection = useContext(COLLECTION_HERO_CONTEXT);
  let isCatalog = useContext(MAIN_COLLECTION_CONTEXT)?.scope === "catalog";
  let { t } = useTranslation();
  let { pageWidth } = useThemeSettings<{ pageWidth?: number }>();
  let media = image?.url?.trim() ? image : collection?.image;
  let url = media?.url.trim();
  let sources = url
    ? collectionHeroImageSources(url, media?.width, contentWidth, pageWidth)
    : null;
  let altText = media?.altText?.trim();
  let showLabel = !!label?.trim();
  let title = isCatalog ? catalogHeading : collection?.title;
  let showHeading = isCatalog ? !!title?.trim() : !!collection;
  let description = (
    isCatalog ? catalogDescription : collection?.description
  )?.trim();
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h1",
    "text-heading-h4 min-[1024px]:text-heading-h3",
  );

  return (
    <section
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("soundx-collection-hero", className)}
      data-content-width={contentWidth}
    >
      <div
        className="soundx-collection-hero__card bg-header-background text-text-inverse"
        data-content-position={contentPosition}
        style={{
          borderRadius: roundedCorners === false ? 0 : cornerRadius,
        }}
      >
        {sources && (
          <>
            {/* biome-ignore lint/performance/noImgElement: The Storefront CDN sizes the original media. */}
            <img
              className="absolute inset-0 size-full object-cover"
              style={{ objectPosition: imagePosition }}
              {...sources}
              fetchPriority="high"
              alt={altText === title?.trim() ? "" : (altText ?? "")}
              width={media?.width ?? undefined}
              height={media?.height ?? undefined}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-media-overlay/10"
            />
          </>
        )}
        <div className="soundx-collection-hero__content">
          {isCatalog || collection ? (
            <>
              {(showLabel || showHeading) && (
                <div className="flex flex-col gap-2">
                  {showLabel && (
                    <p className="font-heading text-heading-title">{label}</p>
                  )}
                  {showHeading && (
                    <Heading
                      className={cn("font-heading", typography)}
                      data-collection-hero-title=""
                    >
                      {title}
                    </Heading>
                  )}
                </div>
              )}
              {description && (
                <p className="font-sans text-ui-base-medium">{description}</p>
              )}
            </>
          ) : (
            <p className="font-sans text-ui-base-medium">
              {t("collection.heroPreview")}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export { schema } from "./schema";
