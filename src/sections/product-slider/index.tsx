"use client";

import { useItemInstance, useStudioSelection } from "@weaverse/hydrogen/next";
import {
  Children,
  isValidElement,
  type ReactNode,
  type Ref,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { useRecommendationBadge } from "@/sections/use-recommendation-badge";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { SliderAction } from "./action";
import { ProductSliderCarousel, useSliderText } from "./carousel";
import type { SliderCollection, SliderProduct } from "./loader";
import { PRODUCT_SLIDER_CARD_SETTINGS } from "./product";
import {
  PRODUCT_SLIDER_CAROUSEL_DEFAULTS,
  PRODUCT_SLIDER_TYPES,
  sliderCollectionHandle,
} from "./schema";
import "./product-slider.css";

export type SliderProps = WeaverseElementProps & {
  children?: ReactNode;
  collection?: { handle?: unknown } | null;
  loaderData?: SliderCollection | null;
  heading?: string;
  headingLevel?: string;
  viewAllLabel?: string;
  viewAllUrl?: string;
  productHeadingLevel?: string;
  reviewCountColor?: string;
  availabilityColor?: string;
  showBadges?: boolean;
  ref?: Ref<HTMLElement>;
};

type ProductSliderProps = SliderProps & { layout?: string };

type Block = {
  id: string;
  type: string;
  hidden?: boolean;
  title?: string;
  blank: boolean;
};

export default function ProductSlider(props: ProductSliderProps) {
  return <ProductSliderSection {...props} showcaseBannerType={undefined} />;
}

export function ProductSliderSection({
  children,
  layout,
  collection,
  loaderData,
  heading = PRODUCT_SLIDER_CAROUSEL_DEFAULTS.heading,
  headingLevel,
  viewAllLabel = PRODUCT_SLIDER_CAROUSEL_DEFAULTS.viewAllLabel,
  viewAllUrl,
  productHeadingLevel,
  reviewCountColor,
  availabilityColor,
  showBadges = PRODUCT_SLIDER_CAROUSEL_DEFAULTS.showBadges,
  showcaseBannerType,
  className,
  ref,
  ...rest
}: ProductSliderProps & { showcaseBannerType?: string }) {
  let instance = useItemInstance();
  let carousel = Boolean(showcaseBannerType) || layout === "carousel";
  let handle = sliderCollectionHandle(collection);
  let source = handle && loaderData?.handle === handle ? loaderData : null;
  let badgeLabel = useRecommendationBadge(showBadges);
  let page =
    source?.status === "ready" ? (badgeLabel ? source.ranked : source) : null;
  if (!page?.products.length) page = null;
  let text = useSliderText();
  let studio = Boolean(
    instance?.weaverse.isDesignMode || instance?.weaverse.isPreviewMode,
  );
  let { selectedItemId: outlineSelection } = useStudioSelection();
  let nodes = new Map(
    Children.toArray(children)
      .filter(isValidElement<{ id: string }>)
      .map((node) => [node.props.id, node]),
  );
  // The SDK can fall back to legacy childIds after the last child is deleted.
  if (instance?.data.children?.length === 0) nodes.clear();
  let stores = [...nodes.keys()].flatMap((id) => {
    let item = instance?.weaverse.itemInstances.get(id);
    return item ? [item] : [];
  });
  let snapshot = () =>
    JSON.stringify(
      stores.map((item): Block => {
        let data = item.getSnapShot();
        let product = data.product as { handle?: unknown } | null | undefined;
        return {
          id: data.id,
          type: data.type,
          hidden: Boolean(
            data.__hidden || data.deletedAt || data.deleted === true,
          ),
          title: (data.loaderData as SliderProduct | null | undefined)?.title,
          blank: typeof product?.handle !== "string" || !product.handle.trim(),
        };
      }),
    );
  let blocks = JSON.parse(
    useSyncExternalStore(
      (notify) => {
        let unsubscribe = stores.map((item) => item.subscribe(notify));
        return () => {
          for (let off of unsubscribe) off();
        };
      },
      snapshot,
      snapshot,
    ),
  ) as Block[];
  let visible = blocks.filter((block) => !block.hidden);
  let products = visible.filter(
    (block) => block.type === PRODUCT_SLIDER_TYPES.product,
  );
  let slides = products.filter(
    (block): block is Block & { title: string } => block.title !== undefined,
  );
  let banner = visible.find(
    (block) =>
      block.type === (showcaseBannerType ?? PRODUCT_SLIDER_TYPES.banner),
  );

  let [selectedId, select] = useState<string>();
  let [previousOutline, setPreviousOutline] = useState(outlineSelection);
  if (previousOutline !== outlineSelection) {
    setPreviousOutline(outlineSelection);
    if (
      !carousel &&
      studio &&
      products.some(({ id }) => id === outlineSelection)
    ) {
      select(outlineSelection ?? undefined);
    }
  }
  let activeIndex = Math.max(
    0,
    slides.findIndex(({ id }) => id === selectedId),
  );
  let active = slides[activeIndex];
  let selectedBlank = studio
    ? products.find(({ id, blank }) => id === selectedId && blank)
    : undefined;
  let current =
    selectedBlank ??
    active ??
    (studio ? products.find(({ blank }) => blank) : undefined);
  let swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  let suppressClick = useRef(false);

  let panel = !carousel && current && (
    <div className="soundx-product-slider-panel">
      <div
        className="soundx-product-slider-view"
        aria-live="polite"
        onPointerDown={(event) => {
          if (!event.isPrimary) return;
          suppressClick.current = false;
          if (event.pointerType === "touch" || event.pointerType === "pen") {
            swipe.current = {
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
            };
          }
        }}
        onPointerCancel={() => {
          swipe.current = null;
        }}
        onPointerUp={(event) => {
          let start = swipe.current;
          if (!start || start.id !== event.pointerId) return;
          swipe.current = null;
          let dx = event.clientX - start.x;
          let dy = event.clientY - start.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            suppressClick.current = true;
            let next = slides[activeIndex + (dx < 0 ? 1 : -1)];
            if (next) select(next.id);
          }
        }}
        onClickCapture={(event) => {
          if (event.detail > 0 && suppressClick.current) {
            event.preventDefault();
            event.stopPropagation();
            suppressClick.current = false;
          }
        }}
      >
        <div key={current.id} className="soundx-product-slider-slide">
          {nodes.get(current.id)}
        </div>
      </div>
      {slides.length > 1 && (
        <fieldset
          className="soundx-product-slider-pagination"
          aria-label={STATIC_CONTENT.productSlider.products}
        >
          {slides.map(({ id, title }) => (
            <button
              key={id}
              type="button"
              className="soundx-product-slider-page"
              aria-label={STATIC_CONTENT.productSlider.selectProduct(title)}
              aria-pressed={current?.id === id}
              onClick={() => select(id)}
            >
              <span />
            </button>
          ))}
        </fieldset>
      )}
    </div>
  );

  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h4",
  );

  return (
    <section
      {...elementAttributes(rest)}
      className={cn("soundx-product-slider", className)}
      data-layout={carousel ? "carousel" : "pager"}
      ref={ref}
    >
      <PRODUCT_SLIDER_CARD_SETTINGS.Provider
        value={{
          carousel,
          showcaseHover: Boolean(showcaseBannerType),
          productHeadingLevel,
          reviewCountColor,
          availabilityColor,
          badgeLabel,
          studio,
        }}
      >
        {carousel ? (
          <div
            className="soundx-product-slider-carousel-inner"
            data-has-products={Boolean(page)}
          >
            <div className="soundx-product-slider-carousel-header">
              {heading?.trim() && (
                <Heading className={cn("font-heading", typography)}>
                  {heading}
                </Heading>
              )}
              <SliderAction label={viewAllLabel} url={viewAllUrl} textLink />
            </div>
            <div
              className="soundx-product-slider-carousel-row"
              data-split={Boolean(banner && page)}
            >
              {banner && nodes.get(banner.id)}
              {page && source && (
                <ProductSliderCarousel
                  key={`${source.handle}:${badgeLabel ? "ranked" : "raw"}`}
                  source={page}
                  handle={source.handle}
                  order={badgeLabel ? "ranked" : "raw"}
                />
              )}
              {studio && !page && (
                <p className="soundx-product-slider-carousel-hint">
                  {text(
                    !handle
                      ? "chooseCollection"
                      : source?.status === "ready"
                        ? "emptyCollection"
                        : "unavailableCollection",
                  )}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div
            className="soundx-product-slider-row"
            data-split={Boolean(banner && current)}
          >
            {banner && nodes.get(banner.id)}
            {panel}
          </div>
        )}
      </PRODUCT_SLIDER_CARD_SETTINGS.Provider>
    </section>
  );
}

export { schema } from "./schema";
