"use client";

import { useItemInstance } from "@weaverse/hydrogen/next";
import Link from "@/components/storefront-link";
import { type Ref, useContext, useState } from "react";
import { cn } from "@/lib/cn";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { COMPARISON_CONTEXT } from "./context";
import type { loadComparisonProduct } from "./loader";

type ProductData = NonNullable<
  Awaited<ReturnType<typeof loadComparisonProduct>>
>;

const TABLE_NAMES = ["Arc Buds Pro", "HX-01", "Studio H9"];
const CARDS_EXAMPLES = [
  {
    title: "MW65 (Silver Metal / Brown Leather)",
    url: "/sections/comparison/mw65.png",
    price: "$499.00",
  },
  {
    title: "MW50+ (Silver Metal / Black Leather)",
    url: "/sections/comparison/mw50.png",
    price: "$299.00",
  },
];

export default function ComparisonProduct({
  label,
  loaderData: product,
  className,
  ref,
  ...rest
}: WeaverseElementProps & {
  label?: string;
  loaderData?: ProductData | null;
  ref?: Ref<HTMLDListElement>;
}) {
  let context = useContext(COMPARISON_CONTEXT);
  let runtime = useItemInstance()?.weaverse;
  let studio = runtime?.isDesignMode || runtime?.isPreviewMode;
  let [selection, setSelection] = useState<{
    productId: string;
    label: string;
    previousUrl?: string;
  } | null>(null);
  let [loadedUrls, setLoadedUrls] = useState<string[]>([]);
  let selectedColor =
    product?.colors.find(
      (color) =>
        selection?.productId === product.id && color.label === selection.label,
    ) ?? product?.colors[0];
  let attrs = elementAttributes(rest);
  let index = context?.productIds.indexOf(attrs["data-wv-id"]) ?? -1;
  let example =
    studio && !product && index >= 0
      ? context?.cards
        ? CARDS_EXAMPLES[index % CARDS_EXAMPLES.length]
        : {
            title: TABLE_NAMES[index % TABLE_NAMES.length],
            url: "/sections/comparison/headphones.png",
            price: "",
          }
      : undefined;
  let sampleImage = example
    ? { url: example.url, altText: example.title }
    : undefined;
  let image = selectedColor?.variantImage ?? product?.image ?? sampleImage;
  let images = Array.from(
    new Map(
      [
        product?.image,
        sampleImage,
        ...(product?.colors.map((color) => color.variantImage) ?? []),
      ]
        .filter((image) => image?.url)
        .map((image) => [image?.url, image]),
    ).values(),
  );
  let visibleUrl =
    image?.url && loadedUrls.includes(image.url)
      ? image.url
      : selection?.productId === product?.id && selection?.previousUrl
        ? selection.previousUrl
        : (product?.image?.url ?? image?.url);
  if (!context || index < 0) return null;
  let title = product?.title ?? example?.title;
  let href = product?.href;
  let preview = image?.url ? (
    <div className="soundx-comparison-image relative">
      {images.map(
        (candidate) =>
          candidate && (
            // biome-ignore lint/performance/noImgElement: Merchant-owned media from Storefront API.
            <img
              key={candidate.url}
              src={candidate.url}
              alt={
                candidate.url === visibleUrl
                  ? candidate.altText || title || ""
                  : ""
              }
              aria-hidden={candidate.url !== visibleUrl}
              width={160}
              height={160}
              className="soundx-comparison-variant-image absolute inset-0 size-full object-contain"
              data-active={candidate.url === visibleUrl}
              loading="lazy"
              onLoad={async (event) => {
                let loadedImage = event.currentTarget;
                try {
                  await loadedImage.decode();
                } catch {
                  // Keep the previous image if the new image cannot be decoded.
                  return;
                }
                setLoadedUrls((urls) =>
                  urls.includes(candidate.url)
                    ? urls
                    : [...urls, candidate.url],
                );
              }}
            />
          ),
      )}
    </div>
  ) : null;
  return (
    <dl
      {...attrs}
      ref={ref}
      className={cn("soundx-comparison-product", className)}
      style={{
        gridColumn: index + 1,
        gridRow: `1 / span ${context.rows.length + (context.cards ? 1 : 2)}`,
      }}
    >
      {!context.cards && (
        <div className="soundx-comparison-cell soundx-comparison-product-preview">
          {preview}
        </div>
      )}
      <div className="soundx-comparison-cell soundx-comparison-product-header">
        {context.cards && preview}
        {title &&
          (href ? (
            <Link href={href} className="font-sans text-ui-base font-bold">
              {title}
            </Link>
          ) : (
            <p className="font-sans text-ui-base font-bold">{title}</p>
          ))}
        {label && (
          <p className="font-sans text-ui-sm font-bold uppercase text-success">
            {label}
          </p>
        )}
        {context.cards && (product || example) && (
          <p className="soundx-comparison-header-price font-sans text-ui-base">
            {product?.price ?? example?.price}
          </p>
        )}
      </div>
      {context.rows.map((row) => {
        let field = product?.metafields.find(
          (field) =>
            field.namespace === (row.namespace ?? "info") &&
            field.key === row.key,
        );
        return (
          <div
            key={row.id}
            className="soundx-comparison-cell"
            data-price={row.source === "price" || undefined}
          >
            <dt className="sr-only">{row.label}</dt>
            <dd
              className={
                row.source === "colors" ? undefined : "soundx-comparison-value"
              }
            >
              {row.source === "colors" ? (
                <ul className="flex flex-wrap items-center gap-2">
                  {product?.colors.map((color) => (
                    <li key={color.label}>
                      <button
                        type="button"
                        title={color.label}
                        aria-label={color.label}
                        aria-pressed={selectedColor?.label === color.label}
                        onClick={() =>
                          product &&
                          setSelection({
                            productId: product.id,
                            label: color.label,
                            previousUrl: visibleUrl,
                          })
                        }
                        className="soundx-comparison-swatch rounded-sm border border-border-subtle p-0.5"
                      >
                        <span
                          className={cn(
                            "block w-7 rounded-sm bg-contain bg-center bg-no-repeat",
                            color.color ? "h-2.5" : "h-7",
                          )}
                          style={{
                            backgroundColor: color.color,
                            backgroundImage:
                              !color.color && color.image?.url
                                ? `url("${color.image.url}")`
                                : undefined,
                          }}
                        >
                          <span
                            className={
                              color.color || color.image?.url
                                ? "sr-only"
                                : "font-sans text-ui-sm"
                            }
                          >
                            {color.label}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                (row.source === "price" ? product?.price : field?.value) || "—"
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
export { comparisonProductSchema as schema } from "./schema";
