import { useTranslation } from "@weaverse/hydrogen/next";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import {
  getVisibleGalleryImages,
  scrollToGalleryImage,
} from "@/sections/gallery-track";
import type { ListingSlice } from "@/sections/main-collection/data-context";
import { appendSliderProducts, sliderPageParams } from "./pagination";
import { ProductSliderCollectionCard } from "./product";

type CarouselProps = {
  source: ListingSlice;
  handle: string;
  order: "raw" | "ranked";
};
type TextKey = Exclude<
  keyof typeof STATIC_CONTENT.productSlider,
  "selectProduct"
>;

export function useSliderText() {
  let { t } = useTranslation();
  return (key: TextKey) => {
    let path = `productSlider.${key}`;
    let translated = t(path).trim();
    return translated && translated !== path
      ? translated
      : STATIC_CONTENT.productSlider[key];
  };
}

export function ProductSliderCarousel({
  source,
  handle,
  order,
}: CarouselProps) {
  let [snapshot, setSnapshot] = useState({ source, revision: 0 });
  // Studio replaces loaderData even when revalidation keeps the same cursor.
  if (snapshot.source !== source) {
    setSnapshot({ source, revision: snapshot.revision + 1 });
  }
  return (
    <CarouselTrack
      key={snapshot.revision}
      source={source}
      handle={handle}
      order={order}
    />
  );
}

function remainingScroll(node: HTMLElement) {
  return node.scrollWidth - node.clientWidth - node.scrollLeft;
}

function CarouselTrack({ source, handle, order }: CarouselProps) {
  let track = useRef<HTMLUListElement>(null);
  let trackId = useId();
  let [page, setPage] = useState(() => ({
    products: appendSliderProducts([], source.products),
    nextHref: source.nextHref,
  }));
  let [bounds, setBounds] = useState({ previous: false, next: false });
  let [status, setStatus] = useState<"idle" | "loading" | "error" | "stale">(
    "idle",
  );
  let pending = useRef<AbortController | null>(null);
  let failedCursor = useRef<string | null>(null);
  let seenCursors = useRef(new Set<string>());
  let interacted = useRef(false);
  let lastScroll = useRef(0);
  let requestedIndex = useRef<number | null>(null);
  let text = useSliderText();
  let query = sliderPageParams(
    page.nextHref,
    handle,
    seenCursors.current,
    order,
  );
  let cursor = query?.get("after");
  let canGoNext = bounds.next || Boolean(cursor);

  useLayoutEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
    },
    [],
  );

  useLayoutEffect(() => {
    let node = track.current;
    if (!node) return;
    if (requestedIndex.current !== null) {
      scrollToGalleryImage(node, requestedIndex.current);
      requestedIndex.current = null;
    }
    function update() {
      if (!node) return;
      let previous = node.scrollLeft > 2;
      let next = remainingScroll(node) > 2;
      setBounds((current) =>
        current.previous === previous && current.next === next
          ? current
          : { previous, next },
      );
    }
    let observer = new ResizeObserver(update);
    observer.observe(node);
    let lastSlide = node.children.item(page.products.length - 1);
    if (lastSlide) observer.observe(lastSlide);
    node.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      node.removeEventListener("scroll", update);
    };
  }, [page.products.length]);

  async function loadMore(moveTo?: number) {
    if (
      !query ||
      !cursor ||
      pending.current ||
      (moveTo === undefined && failedCursor.current === cursor)
    )
      return;
    let controller = new AbortController();
    pending.current = controller;
    setStatus("loading");

    try {
      let response = await fetch(
        `/api/collection-showcase/${encodeURIComponent(handle)}?${query}`,
        { signal: controller.signal },
      );
      if (pending.current !== controller || controller.signal.aborted) return;
      if (response.status === 409) {
        // A cursor from another snapshot cannot append without changing order.
        setPage({ products: page.products, nextHref: undefined });
        setStatus("stale");
        return;
      }
      if (!response.ok) throw new Error("Collection page unavailable");
      let next: ListingSlice = await response.json();
      if (pending.current !== controller || controller.signal.aborted) return;

      let products = appendSliderProducts(page.products, next.products);
      seenCursors.current.add(cursor);
      failedCursor.current = null;
      let nextHref = sliderPageParams(
        next.nextHref,
        handle,
        seenCursors.current,
        order,
      )
        ? next.nextHref
        : undefined;
      if (moveTo !== undefined && products.length > page.products.length) {
        requestedIndex.current = moveTo;
      }
      setPage({ products, nextHref });
      setStatus("idle");
    } catch {
      if (pending.current === controller && !controller.signal.aborted) {
        failedCursor.current = cursor;
        setStatus("error");
      }
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  function move(direction: -1 | 1) {
    let node = track.current;
    if (!node || (direction === 1 && pending.current)) return;
    let left = node.getBoundingClientRect().left;
    let current = getVisibleGalleryImages(node).findIndex(
      (slide) => slide.getBoundingClientRect().right > left + 2,
    );
    if (current < 0) return;
    interacted.current = true;
    if (direction === 1 && remainingScroll(node) <= 2) {
      void loadMore(current + 1);
    } else {
      scrollToGalleryImage(node, current + direction);
    }
  }

  return (
    <div
      className="soundx-product-slider-carousel-frame"
      data-overflow={bounds.previous || canGoNext}
    >
      <ul
        ref={track}
        id={trackId}
        className="soundx-product-slider-carousel-track"
        aria-label={text("products")}
        onPointerDown={(event) => {
          if (event.pointerType === "touch" || event.pointerType === "pen") {
            interacted.current = true;
          }
        }}
        onWheel={(event) => {
          if (event.deltaX || event.shiftKey) interacted.current = true;
        }}
        onScroll={(event) => {
          let node = event.currentTarget;
          let forward = node.scrollLeft > lastScroll.current;
          lastScroll.current = node.scrollLeft;
          if (
            interacted.current &&
            forward &&
            status === "idle" &&
            remainingScroll(node) <= node.clientWidth + 2
          ) {
            void loadMore();
          }
        }}
      >
        {page.products.map((product) => (
          <li
            key={product.id}
            data-product-id={product.id}
            className="soundx-product-slider-carousel-slide"
            data-gallery-image=""
          >
            <ProductSliderCollectionCard product={product} />
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="soundx-product-slider-arrow"
        data-direction="previous"
        aria-label={text("previousProduct")}
        aria-controls={trackId}
        aria-disabled={!bounds.previous}
        tabIndex={bounds.previous ? 0 : -1}
        onClick={() => {
          if (bounds.previous) move(-1);
        }}
      >
        <Icon name="arrow-right" size={20} className="rotate-180" />
      </button>
      <button
        type="button"
        className="soundx-product-slider-arrow"
        data-direction="next"
        aria-label={text(
          status === "error" && !bounds.next ? "retry" : "nextProduct",
        )}
        aria-controls={trackId}
        aria-disabled={!canGoNext}
        aria-busy={status === "loading"}
        tabIndex={canGoNext ? 0 : -1}
        onClick={() => {
          if (canGoNext) move(1);
        }}
      >
        <Icon name="arrow-right" size={20} />
      </button>
      <p
        role="status"
        className={
          status === "error" || status === "stale"
            ? "soundx-product-slider-carousel-feedback"
            : "sr-only"
        }
      >
        {status === "loading"
          ? text("loading")
          : status === "error"
            ? text("loadError")
            : status === "stale"
              ? text("staleOrder")
              : ""}
      </p>
    </div>
  );
}
