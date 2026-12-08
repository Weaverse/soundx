"use client";

import { type Ref, useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { ProductCard } from "@/components/ui/product-card";
import { cn } from "@/lib/cn";
import { bestSellersFirst } from "@/lib/storefront/recommendation-badge";
import type { SimilarProduct } from "@/lib/storefront/shopify/similar-products";
import { useCollectionCard } from "@/sections/collection/use-collection-card";
import {
  getVisibleGalleryImages,
  scrollToGalleryImage,
} from "@/sections/gallery-track";
import { resolveHeading } from "@/sections/heading-level";
import { useRecommendationBadge } from "@/sections/use-recommendation-badge";
import { elementAttributes } from "@/sections/weaverse-element";
import { useProductLabels } from "./blocks";
import { useProductData, useProductEditorPreview } from "./context";
import type { BlockProps } from "./index";
import { MINIMUM_SIMILAR_PRODUCTS, SIMILAR_PRODUCTS_DEFAULTS } from "./schema";

type SimilarProductsProps = BlockProps & {
  heading?: string;
  headingLevel?: string;
  maximumProducts?: number;
  showBadges?: boolean;
};

export function ProductSimilarProducts({
  className,
  heading,
  headingLevel,
  maximumProducts = SIMILAR_PRODUCTS_DEFAULTS.maximumProducts,
  showBadges = SIMILAR_PRODUCTS_DEFAULTS.showBadges,
  ref,
  ...rest
}: SimilarProductsProps) {
  let products = useProductData()?.similarProducts ?? [];
  let badgeLabel = useRecommendationBadge(showBadges);
  let ranked = badgeLabel
    ? bestSellersFirst(products, (product) => product.bestSeller)
    : products;
  let editorPreview = useProductEditorPreview();
  let text = useProductLabels();
  let headingId = useId();
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "soundx-mp-similar-heading",
  );
  let limit = Number.isInteger(maximumProducts)
    ? Math.min(
        SIMILAR_PRODUCTS_DEFAULTS.maximumProducts,
        Math.max(MINIMUM_SIMILAR_PRODUCTS, maximumProducts),
      )
    : SIMILAR_PRODUCTS_DEFAULTS.maximumProducts;
  if (!products.length && !editorPreview) return null;

  return (
    <section
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLElement>}
      className={cn("soundx-mp-similar", className)}
      aria-labelledby={headingId}
    >
      <Heading className={cn("font-heading", typography)} id={headingId}>
        {heading?.trim() || text("similarProducts")}
      </Heading>
      {products.length ? (
        <SimilarProductTrack
          products={ranked.slice(0, limit)}
          badgeLabel={badgeLabel}
        />
      ) : (
        <p className="soundx-mp-editor-empty">{text("similarProductsEmpty")}</p>
      )}
    </section>
  );
}

function SimilarProductTrack({
  products,
  badgeLabel,
}: {
  products: SimilarProduct[];
  badgeLabel: string;
}) {
  let track = useRef<HTMLDivElement>(null);
  let trackId = useId();
  let [bounds, setBounds] = useState({ previous: false, next: false });
  let text = useProductLabels();

  useEffect(() => {
    let node = track.current;
    if (!node) return;
    function update() {
      if (!node) return;
      let previous = node.scrollLeft > 2;
      let next = node.scrollWidth - node.clientWidth - node.scrollLeft > 2;
      setBounds((current) =>
        current.previous === previous && current.next === next
          ? current
          : { previous, next },
      );
    }
    let observer = new ResizeObserver(update);
    observer.observe(node);
    let last = node.children.item(products.length - 1);
    if (last) observer.observe(last);
    node.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      node.removeEventListener("scroll", update);
    };
  }, [products.length]);

  function move(direction: number) {
    let node = track.current;
    if (!node) return;
    let left = node.getBoundingClientRect().left;
    let current = getVisibleGalleryImages(node).findIndex(
      (item) => item.getBoundingClientRect().right > left + 2,
    );
    scrollToGalleryImage(node, current + direction);
  }

  return (
    <div className="soundx-mp-similar-frame">
      <div ref={track} id={trackId} className="soundx-mp-similar-track">
        {products.map((product) => (
          <div
            className="soundx-mp-similar-slide"
            data-gallery-image=""
            data-product-id={product.id}
            key={product.id}
          >
            <SimilarProductCard product={product} badgeLabel={badgeLabel} />
          </div>
        ))}
      </div>
      {(bounds.previous || bounds.next) && (
        <>
          <button
            type="button"
            className="soundx-mp-arrow soundx-mp-previous"
            aria-label={text("previousSimilarProduct")}
            aria-controls={trackId}
            disabled={!bounds.previous}
            onClick={() => move(-1)}
          >
            <Icon name="arrow-right" size={20} className="rotate-180" />
          </button>
          <button
            type="button"
            className="soundx-mp-arrow soundx-mp-next"
            aria-label={text("nextSimilarProduct")}
            aria-controls={trackId}
            disabled={!bounds.next}
            onClick={() => move(1)}
          >
            <Icon name="arrow-right" size={20} />
          </button>
        </>
      )}
    </div>
  );
}

function SimilarProductCard({
  product,
  badgeLabel,
}: {
  product: SimilarProduct;
  badgeLabel: string;
}) {
  let { card, variant } = useCollectionCard(product);
  return (
    <ProductCard
      {...card}
      alignRows
      href={product.href}
      title={product.title}
      brand={product.vendor}
      rating={product.rating}
      compareAtPrice={variant ? card.compareAtPrice : product.compareAtPrice}
      badges={
        badgeLabel && product.bestSeller
          ? [
              {
                label: badgeLabel,
                variant: "custom",
                backgroundColor: "var(--color-primary-background)",
                textColor: "var(--color-text-inverse)",
              },
            ]
          : undefined
      }
    />
  );
}
