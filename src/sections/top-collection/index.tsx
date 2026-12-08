import { useItemInstance, useTranslation } from "@weaverse/hydrogen/next";
import { type Ref, useContext } from "react";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { COLLECTION_DIRECTORY_CONTEXT } from "@/sections/collection-directory/data-context";
import { CollectionNavigationRail } from "@/sections/collection-navigation";
import { COLLECTION_NAVIGATION_DEFAULTS } from "@/sections/collection-navigation/schema";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import "./top-collection.css";

type TopCollectionProps = WeaverseElementProps & {
  heading?: string;
  headingLevel?: string;
  ref?: Ref<HTMLElement>;
};

export default function TopCollection({
  heading = STATIC_CONTENT.collection.topCollections,
  headingLevel,
  className,
  ref,
  ...rest
}: TopCollectionProps) {
  let directory = useContext(COLLECTION_DIRECTORY_CONTEXT);
  let runtime = useItemInstance()?.weaverse;
  let { t } = useTranslation();
  let tiles = directory?.status === "ready" ? directory.tiles : undefined;
  if (!tiles?.length && !runtime?.isDesignMode && !runtime?.isPreviewMode) {
    return null;
  }

  let title =
    heading === STATIC_CONTENT.collection.topCollections
      ? t("collection.topCollections")
      : heading.trim();
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h4",
  );

  return (
    <nav
      {...elementAttributes(rest)}
      aria-label={title || t("collection.navigation")}
      className={cn("soundx-top-collection", className)}
      ref={ref}
    >
      {title && (
        <Heading className={cn("font-heading", typography)}>{title}</Heading>
      )}
      {tiles?.length ? (
        <CollectionNavigationRail
          tiles={tiles}
          visibleDesktop={COLLECTION_NAVIGATION_DEFAULTS.visibleDesktop}
          visibleTablet={COLLECTION_NAVIGATION_DEFAULTS.visibleTablet}
          visibleMobile={COLLECTION_NAVIGATION_DEFAULTS.visibleMobile}
        />
      ) : (
        <p className="text-ui-base text-text-main">
          {t(
            directory?.status === "error"
              ? "collections.error"
              : "collections.empty",
          )}
        </p>
      )}
    </nav>
  );
}
