"use client";

import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { QuantityInput } from "@/components/ui/quantity-input";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import type { loadFeaturedProduct } from "./loader";
import { ProductGallery } from "./product-gallery";
import { getVariantGallery, isFinishOption } from "./variant-gallery";

type PurchaseData = Extract<
  Awaited<ReturnType<typeof loadFeaturedProduct>>,
  { layout: "purchase" }
>;

export function FeaturedProductPurchase({
  product,
  addToBagLabel,
  productDetailsLabel,
  showShopPay,
  shipping,
}: {
  product: PurchaseData;
  addToBagLabel?: string;
  productDetailsLabel?: string;
  showShopPay?: boolean;
  shipping?: ReactNode;
}) {
  let [variantId, setVariantId] = useState<string>();
  let quantityInput = useRef<HTMLInputElement>(null);
  let quantityAnimation = useRef<Animation | null>(null);

  function animateQuantity(quantity: number | undefined) {
    let input = quantityInput.current;
    if (
      !input ||
      quantity === undefined ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    quantityAnimation.current?.cancel();
    quantityAnimation.current = input.animate(
      [
        { transform: "translateY(3px)", opacity: 0.65 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }

  let variant =
    product.variants.find(
      ({ id }) => id === (variantId ?? product.initialVariantId),
    ) ?? product.variants[0];
  let gallery = getVariantGallery(
    product.images,
    product.variants,
    variant,
    product.featuredImage,
  );
  let galleryKey = JSON.stringify(gallery.map(({ url }) => url));
  let labels = STATIC_CONTENT.featuredProduct;

  return (
    <>
      <ProductGallery
        key={galleryKey}
        images={gallery}
        animate={variantId !== undefined}
      />
      <div className="soundx-featured-purchase">
        <div className="soundx-featured-product-copy">
          {product.vendor && (
            <p className="soundx-featured-vendor">{product.vendor}</p>
          )}
          <h2 className="font-heading text-heading-h4">
            <Link href={product.href}>{product.title}</Link>
          </h2>
          {variant && (
            <p
              key={`price-${variant.id}`}
              className="soundx-featured-price"
              data-variant-feedback={variantId !== undefined ? "" : undefined}
            >
              {variant.formattedPrice}{" "}
              {variant.formattedCompareAtPrice && (
                <del>{variant.formattedCompareAtPrice}</del>
              )}
            </p>
          )}
          {product.description && <p>{product.description}</p>}
          {variant && (
            <p
              key={`stock-${variant.id}`}
              className="soundx-featured-stock"
              data-variant-feedback={variantId !== undefined ? "" : undefined}
              data-available={variant.availableForSale}
            >
              {variant.availableForSale
                ? variant.quantityAvailable != null &&
                  variant.quantityAvailable > 0
                  ? STATIC_CONTENT.collection.availableQuantity(
                      variant.quantityAvailable,
                    )
                  : STATIC_CONTENT.collection.available
                : STATIC_CONTENT.collection.unavailable}
            </p>
          )}
          {productDetailsLabel && (
            <Link className="soundx-featured-details" href={product.href}>
              {productDetailsLabel}
            </Link>
          )}
        </div>
        <div className="soundx-featured-options">
          {product.options
            .filter(
              (option) =>
                option.optionValues.length > 1 || !/^title$/i.test(option.name),
            )
            .map((option) => {
              let selected = variant?.selectedOptions.find(
                ({ name }) => name === option.name,
              )?.value;
              let isColor = isFinishOption(option.name);
              let warranty = /^warranty/i.test(option.name);
              return (
                <fieldset key={option.name} className="soundx-featured-option">
                  <legend>
                    {warranty ? labels.warranty : option.name}
                    {isColor && selected ? `: ${selected}` : ""}
                  </legend>
                  <div>
                    {option.optionValues.map((value) => {
                      let matches = product.variants.filter(
                        ({ selectedOptions }) =>
                          selectedOptions.some(
                            ({ name, value: optionValue }) =>
                              name === option.name &&
                              optionValue === value.name,
                          ),
                      );
                      let exact = matches.find(({ selectedOptions }) =>
                        variant?.selectedOptions.every(
                          ({ name, value: current }) =>
                            name === option.name ||
                            selectedOptions.some(
                              (entry) =>
                                entry.name === name && entry.value === current,
                            ),
                        ),
                      );
                      let candidate =
                        exact ??
                        matches.find(
                          ({ availableForSale }) => availableForSale,
                        ) ??
                        matches[0];
                      let swatch = value.swatch;
                      let catalogSwatch =
                        swatch?.image?.__typename === "MediaImage"
                          ? swatch.image.image
                          : undefined;
                      let swatchImage =
                        isColor && candidate
                          ? (getVariantGallery(
                              product.images,
                              product.variants,
                              candidate,
                            )[0] ?? catalogSwatch)
                          : catalogSwatch;
                      return (
                        <button
                          key={value.name}
                          type="button"
                          aria-pressed={selected === value.name}
                          data-warranty={warranty || undefined}
                          disabled={!candidate}
                          data-swatch={
                            isColor && Boolean(swatch?.color || swatchImage)
                          }
                          onClick={() =>
                            candidate && setVariantId(candidate.id)
                          }
                        >
                          {isColor && swatchImage?.url ? (
                            <Image
                              src={swatchImage.url}
                              alt=""
                              width={24}
                              height={24}
                              unoptimized
                            />
                          ) : isColor && swatch?.color ? (
                            <span
                              className="soundx-featured-swatch"
                              style={{ backgroundColor: swatch.color }}
                            />
                          ) : warranty ? (
                            value.name
                              .replace(/^1 years$/i, "1 Year")
                              .replace(/^(\d+) months?$/i, "$1 Month")
                              .replace(/^(\d+) years?$/i, "$1 Year")
                          ) : (
                            value.name
                          )}
                          {isColor && (swatchImage?.url || swatch?.color) && (
                            <span className="sr-only">{value.name}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          <div className="soundx-featured-buy">
            <QuantityInput
              key={variant?.id}
              ref={quantityInput}
              onValueChange={animateQuantity}
              className="soundx-featured-quantity"
              defaultValue={1}
              min={1}
              max={
                variant?.quantityAvailable && variant.quantityAvailable > 0
                  ? variant.quantityAvailable
                  : undefined
              }
              disabled={!variant?.availableForSale}
              aria-label={labels.quantity}
              incrementLabel={labels.increase}
              decrementLabel={labels.decrease}
            />
            {addToBagLabel && (
              <Button
                aria-disabled="true"
                className="soundx-featured-bag"
                type="button"
              >
                {addToBagLabel}
              </Button>
            )}
            {showShopPay && (
              <Button
                type="button"
                aria-disabled="true"
                className="soundx-featured-shop-pay"
                fullWidth
              >
                <Image
                  src="/icons/featured-product/shop-pay.png"
                  alt={labels.shopPay}
                  width={67}
                  height={16}
                  unoptimized
                />
              </Button>
            )}
            {shipping}
          </div>
        </div>
      </div>
    </>
  );
}
