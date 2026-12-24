"use client";

import { useMarketParams } from "@/components/market/market-provider";
import { withStorefrontLocale } from "@/lib/storefront/locale-href";
import { useItemInstance } from "@weaverse/hydrogen/next";
import {
  createContext,
  type CSSProperties,
  type ReactNode,
  useContext,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/cn";
import { isSectionTablet, supportsSectionHover } from "@/sections/interaction";
import type { WeaverseElementProps } from "@/sections/weaverse-element";
import {
  COLLECTION_LIST_EXAMPLES,
  type CollectionImagePosition,
} from "./schema";

export type CollectionContent = {
  handle?: string;
  title: string;
  href?: string;
  imageUrl?: string;
  productCount?: number;
};

export type CollectionItemSettings = {
  image?: { url?: string };
  imagePosition?: CollectionImagePosition;
  showProductCount?: boolean;
};

export function resolveCollectionContent(
  content: CollectionContent,
  {
    image,
    imagePosition = "center center",
    showProductCount,
  }: CollectionItemSettings,
) {
  return {
    ...content,
    imageUrl: image?.url || content.imageUrl,
    imagePosition,
    productCount: showProductCount === false ? undefined : content.productCount,
  };
}

type MarqueeCollection = ReturnType<typeof resolveCollectionContent> & {
  id: string;
};

export const COLLECTION_MARQUEE_CONTEXT = createContext<{
  preview: (item?: MarqueeCollection) => void;
} | null>(null);

export function CollectionMarqueeEntry({
  item,
  duplicate,
  className,
  ...attributes
}: WeaverseElementProps & {
  item: MarqueeCollection;
  duplicate?: boolean;
}) {
  let context = useContext(COLLECTION_MARQUEE_CONTEXT);
  let marketParams = useMarketParams();
  let href = item.handle
    ? withStorefrontLocale(
        `/collections/${encodeURIComponent(item.handle)}`,
        marketParams,
      )
    : undefined;

  return (
    <li
      {...attributes}
      className={cn("soundx-marquee-item", className)}
      aria-hidden={duplicate || undefined}
    >
      <a
        href={href}
        tabIndex={duplicate ? -1 : href ? undefined : 0}
        onPointerEnter={(event) => {
          if (supportsSectionHover(event.pointerType)) {
            context?.preview(item);
          }
        }}
        onPointerLeave={() => context?.preview()}
        onFocus={(event) => {
          if (
            !isSectionTablet() ||
            event.currentTarget.matches(":focus-visible")
          ) {
            context?.preview(item);
          }
        }}
        onBlur={() => context?.preview(undefined)}
        className="soundx-marquee-link font-heading"
      >
        <span>{item.title}</span>
        {item.productCount !== undefined && (
          <span className="soundx-marquee-count">({item.productCount})</span>
        )}
      </a>
    </li>
  );
}

export function CollectionMarquee({
  children,
  clip,
}: {
  children?: ReactNode;
  clip: boolean;
}) {
  let instance = useItemInstance();
  let data = instance?.data;
  let ids: string[] = data?.children
    ? data.children.map((child: { id: string }) => child.id)
    : (data?.childIds ?? []);
  let blocks: NonNullable<ReturnType<typeof useItemInstance>>[] = ids
    .map((id) => instance?.weaverse.itemInstances.get(id))
    .filter((block) => block?.data.type === "collection-list-item");
  let snapshot = () =>
    JSON.stringify(blocks.map((block) => block.getSnapShot()));
  let serialized = useSyncExternalStore(
    (notify) => {
      let unsubscribe = blocks.map((block) => block.subscribe(notify));
      return () => {
        for (let off of unsubscribe) off();
      };
    },
    snapshot,
    snapshot,
  );
  let items = (
    JSON.parse(serialized) as (CollectionItemSettings & {
      id: string;
      __hidden?: boolean;
      previewIndex?: number;
      loaderData?: CollectionContent | null;
    })[]
  ).flatMap((item) => {
    if (item.__hidden) return [];
    let content =
      item.loaderData ??
      (instance?.weaverse.isDesignMode
        ? COLLECTION_LIST_EXAMPLES[item.previewIndex ?? 0]
        : undefined);
    return content
      ? [{ id: item.id, ...resolveCollectionContent(content, item) }]
      : [];
  });
  let [preview, setPreview] = useState<{
    item?: MarqueeCollection;
    visible: boolean;
  }>({
    visible: false,
  });
  let showPreview = (item?: MarqueeCollection) =>
    setPreview((previous) =>
      item?.imageUrl
        ? { item, visible: true }
        : { ...previous, visible: false },
    );
  // Keep the image mounted during fade-out and resolve crop edits by item ID.
  let previewPosition =
    items.find((item) => item.id === preview.item?.id)?.imagePosition ??
    preview.item?.imagePosition;
  return (
    <COLLECTION_MARQUEE_CONTEXT.Provider value={{ preview: showPreview }}>
      <div className={cn("soundx-marquee-viewport", clip && "overflow-clip")}>
        <div
          className="soundx-marquee-preview"
          data-visible={preview.visible}
          aria-hidden="true"
        >
          {preview.item?.imageUrl && (
            // biome-ignore lint/performance/noImgElement: Collection images can be merchant-owned external URLs.
            <img
              key={preview.item.imageUrl}
              src={preview.item.imageUrl}
              style={{ objectPosition: previewPosition }}
              alt=""
            />
          )}
        </div>
        {[0, 1, 2, 3].map((row) => {
          let offset = [0, 359, 651, 161][row];
          let rotated = items.length
            ? [
                ...items.slice((row * 2) % items.length),
                ...items.slice(0, (row * 2) % items.length),
              ]
            : [];
          return (
            <div
              key={row}
              className="soundx-marquee-row"
              style={{ "--marquee-offset": `${offset}px` } as CSSProperties}
            >
              <div className="soundx-marquee-track">
                {[0, 1, 2].map((copy) => (
                  <ul key={copy} className="soundx-marquee-group">
                    {row === 0 && copy === 0
                      ? children
                      : rotated.map((item) => (
                          <CollectionMarqueeEntry
                            key={item.id}
                            item={item}
                            duplicate
                          />
                        ))}
                  </ul>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </COLLECTION_MARQUEE_CONTEXT.Provider>
  );
}
