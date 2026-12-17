"use client";

import { useMarketParams } from "@/components/market/market-provider";
import { withStorefrontLocale } from "@/lib/storefront/locale-href";
import { useItemInstance, type WeaverseImage } from "@weaverse/hydrogen/next";
import { useContext, useId } from "react";
import { cn } from "@/lib/cn";
import { isSectionTablet, supportsSectionHover } from "@/sections/interaction";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { COLLECTION_LIST_CONTEXT } from "./index";
import {
  type CollectionContent,
  type CollectionItemSettings,
  CollectionMarqueeEntry,
  COLLECTION_MARQUEE_CONTEXT,
  resolveCollectionContent,
} from "./collection-marquee";
import { COLLECTION_LIST_EXAMPLES } from "./schema";

type CollectionItemProps = WeaverseElementProps &
  CollectionItemSettings & {
    image?: WeaverseImage;
    titlePlacement?: "on-image" | "below-image";
    titleColor?: string;
    eyebrow?: string;
    previewIndex?: number;
    loaderData?: CollectionContent | null;
  };

export default function CollectionItem({
  image,
  imagePosition,
  showProductCount,
  titlePlacement,
  titleColor,
  eyebrow: customEyebrow,
  loaderData,
  previewIndex = 0,
  className,
  ...rest
}: CollectionItemProps) {
  let context = useContext(COLLECTION_LIST_CONTEXT);
  let marquee = useContext(COLLECTION_MARQUEE_CONTEXT);
  let id = useId();
  let marketParams = useMarketParams();
  let attrs = elementAttributes(rest);
  let studio = useItemInstance()?.weaverse.isDesignMode;
  let content =
    loaderData ?? (studio ? COLLECTION_LIST_EXAMPLES[previewIndex] : null);

  if (!content) return <li {...attrs} hidden />;
  let item = resolveCollectionContent(content, {
    image,
    imagePosition,
    showProductCount,
  });
  if (marquee) {
    return (
      <CollectionMarqueeEntry
        {...attrs}
        className={className}
        item={{ id: attrs["data-wv-id"] ?? id, ...item }}
      />
    );
  }
  if (!context) return <li {...attrs} hidden />;

  let {
    layout,
    activeId,
    setActiveId,
    eyebrow,
    eyebrowAnchorId,
    eyebrowAnchor,
  } = context;
  let { title, href, imageUrl, productCount } = item;
  let cards = layout === "image-cards";
  let titleBelow = cards && titlePlacement === "below-image";
  let background = layout === "background-switch";
  let override = customEyebrow?.trim();
  let itemEyebrow = override || eyebrow;
  let nameColor = cards ? titleColor?.trim() : undefined;
  let name = (
    <span className="flex items-start gap-2">
      <span style={nameColor ? { color: nameColor } : undefined}>{title}</span>
      {!cards && productCount !== undefined && (
        <span className="font-sans text-ui-base">({productCount})</span>
      )}
    </span>
  );
  let media = imageUrl && (
    <span aria-hidden="true" className="soundx-collection-image">
      {/* biome-ignore lint/performance/noImgElement: Studio and Shopify can supply merchant-owned image hosts. */}
      <img
        src={imageUrl}
        alt=""
        className="size-full object-cover"
        style={{ objectPosition: item.imagePosition }}
      />
    </span>
  );

  return (
    <li
      {...attrs}
      className={cn("soundx-collection-item", className)}
      data-collection-ready=""
      data-collection-active={activeId === id ? "" : undefined}
    >
      <a
        href={href && withStorefrontLocale(href, marketParams)}
        tabIndex={!href && !cards ? 0 : undefined}
        className="soundx-collection-link font-heading"
        data-collection-title-below={titleBelow ? "" : undefined}
        onPointerEnter={(event) => {
          if (!cards && supportsSectionHover(event.pointerType)) {
            setActiveId(id);
          }
        }}
        onPointerLeave={
          !cards
            ? (event) => {
                if (supportsSectionHover(event.pointerType)) {
                  setActiveId(undefined);
                }
              }
            : undefined
        }
        onFocus={
          cards
            ? undefined
            : (event) => {
                if (
                  !isSectionTablet() ||
                  event.currentTarget.matches(":focus-visible")
                )
                  setActiveId(id);
              }
        }
        onPointerDown={
          background
            ? () => {
                if (!isSectionTablet()) setActiveId(id);
              }
            : undefined
        }
        onPointerCancel={
          background
            ? () => {
                if (!isSectionTablet()) setActiveId(undefined);
              }
            : undefined
        }
      >
        {titleBelow ? (
          <span className="soundx-collection-card-media">{media}</span>
        ) : (
          media
        )}
        {background &&
          (!override && attrs["data-wv-id"] === eyebrowAnchorId && eyebrowAnchor
            ? eyebrowAnchor
            : itemEyebrow && (
                <span className="font-sans text-ui-base">{itemEyebrow}</span>
              ))}
        <span className="soundx-collection-title">
          <span>{name}</span>
          {!cards && !background && (
            <span aria-hidden="true" className="soundx-collection-title-active">
              {name}
            </span>
          )}
        </span>
      </a>
    </li>
  );
}

export { collectionItemSchema as schema } from "./schema";
