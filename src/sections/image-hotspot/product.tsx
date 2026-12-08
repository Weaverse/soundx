"use client";
import { useState } from "react";
import { ProductCard } from "@/components/ui/product-card";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { storefrontImageUrl } from "@/lib/storefront/image";
import type { HotspotProduct } from "./image-hotspot-item";

export function HotspotProductCard({
  product,
  badgeLabel,
}: {
  product: HotspotProduct;
  badgeLabel?: string;
}) {
  let [color, setColor] = useState<string>();
  let selected =
    product.colors?.find((value) => value.label === color) ??
    product.colors?.[0];
  let variant = selected?.variant;
  let image = variant?.image ?? product.featuredImage;
  let hoverImage = variant
    ? variant.gallery[0]
    : product.images.find((value) => value.url !== image?.url);
  let available = variant?.availableForSale ?? product.availableForSale;
  let quantity = variant
    ? variant.quantityAvailable
    : product.quantityAvailable;
  let availability = available
    ? quantity != null && quantity > 0
      ? STATIC_CONTENT.collection.availableQuantity(quantity)
      : STATIC_CONTENT.collection.available
    : STATIC_CONTENT.collection.unavailable;
  return (
    <div className="soundx-image-hotspot-card">
      <ProductCard
        href={product.href}
        title={product.title}
        brand={product.vendor}
        image={
          image
            ? {
                src: storefrontImageUrl(image.url, 720),
                alt: image.altText || product.title,
                unoptimized: true,
              }
            : null
        }
        hoverImage={
          hoverImage
            ? {
                src: storefrontImageUrl(hoverImage.url, 720),
                alt: hoverImage.altText || product.title,
                unoptimized: true,
              }
            : undefined
        }
        imageTransitionKey={color === undefined ? undefined : variant?.id}
        price={variant?.price ?? product.formattedPrice}
        compareAtPrice={variant?.compareAtPrice}
        badges={
          badgeLabel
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
        rating={product.rating}
        swatches={product.colors?.map((value) => ({
          label: value.label,
          color: value.color,
          image:
            value.swatchImage ??
            (!value.color ? value.variant.image?.url : undefined),
          selected: selected?.label === value.label,
        }))}
        onSwatchSelect={setColor}
        availabilityLabel={availability}
      />
    </div>
  );
}
