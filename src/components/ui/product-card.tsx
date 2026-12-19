import Image from "next/image";
import Link from "@/components/storefront-link";
import type { ReactNode } from "react";

import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

export type ProductCardProps = {
  href?: string;
  title: string;
  titleClassName?: string;
  alignRows?: boolean;
  titleTypography?: string;
  titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  reviewCountColor?: string;
  availabilityColor?: string;
  image: {
    src: string;
    alt: string;
    sizes?: string;
    unoptimized?: boolean;
  } | null;
  price: string;
  brand?: string;
  compareAtPrice?: string;
  priceClassName?: string;
  badges?: Array<
    Pick<BadgeProps, "variant" | "backgroundColor" | "textColor"> & {
      label: string;
    }
  >;
  rating?: { value: number; count?: number; preview?: boolean };
  swatches?: Array<{
    label: string;
    color?: string;
    image?: string;
    selected?: boolean;
  }>;
  onSwatchSelect?: (label: string) => void;
  availabilityLabel?: string;

  hoverImage?: ProductCardProps["image"];
  imageTransitionKey?: string;
  zoomOnHover?: boolean;
  actions?: ReactNode;
};

const RATING_STARS = [1, 2, 3, 4, 5] as const;

function ProductCardLink({
  href,
  className,
  label,
  alignRows,
  children,
}: {
  href?: string;
  className: string;
  label?: string;
  alignRows?: boolean;
  children: ReactNode;
}) {
  return href ? (
    <Link
      href={href}
      aria-label={label}
      className={className}
      data-card-slot={alignRows ? "details" : undefined}
    >
      {children}
    </Link>
  ) : (
    <div
      className={className}
      data-card-slot={alignRows ? "details" : undefined}
    >
      {children}
    </div>
  );
}

export function ProductRating({
  value,
  count,
  preview,
  countColor,
  alignRows,
}: NonNullable<ProductCardProps["rating"]> & {
  countColor?: string;
  alignRows?: boolean;
}) {
  let score = Number.isFinite(value) ? Math.min(5, Math.max(0, value)) : 0;

  return (
    <div
      data-card-slot={alignRows ? "rating" : undefined}
      className="soundx-product-rating flex items-center gap-2 font-sans text-ui-base leading-tight text-text-main"
    >
      <span
        role="img"
        aria-label={`${score}/5`}
        className="flex items-center gap-0.5"
      >
        {RATING_STARS.map((star) => {
          let fill = Math.min(1, Math.max(0, score - star + 1));

          return (
            <span key={star} className="relative size-4 shrink-0">
              <Image
                src="/icons/product-rating-star.svg"
                alt=""
                width={16}
                height={16}
                className={cn("block", fill < 1 && "opacity-25")}
              />
              {fill > 0 && fill < 1 && (
                <span
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${fill * 100}%` }}
                >
                  <Image
                    src="/icons/product-rating-star.svg"
                    alt=""
                    width={16}
                    height={16}
                    className="block max-w-none"
                  />
                </span>
              )}
            </span>
          );
        })}
      </span>
      {count !== undefined && (
        <span style={countColor ? { color: countColor } : undefined}>
          ({count}){preview && " · Demo"}
        </span>
      )}
    </div>
  );
}

export function ProductCard({
  href,
  title,
  titleClassName,
  alignRows,
  titleTypography,
  titleAs: Title = "h3",
  reviewCountColor,
  availabilityColor,
  image,
  price,
  brand,
  compareAtPrice,
  priceClassName,
  badges,
  rating,
  swatches,
  onSwatchSelect,
  availabilityLabel,
  hoverImage,
  imageTransitionKey,
  zoomOnHover,
  actions,
}: ProductCardProps) {
  return (
    <article
      className="group/card flex w-full min-w-0 flex-col gap-6 pb-1"
      data-align-rows={alignRows || undefined}
    >
      <div
        data-card-slot={alignRows ? "media" : undefined}
        className="group/image relative aspect-square w-full overflow-hidden rounded-md bg-background"
      >
        <ProductCardLink
          href={href}
          label={title}
          className="absolute inset-0 rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-border-primary"
        >
          <div
            key={imageTransitionKey}
            className={cn(
              "absolute inset-0",
              imageTransitionKey &&
                "motion-safe:animate-[soundx-variant-image-in_240ms_ease-out]",
            )}
          >
            {image && (
              <Image
                src={image.src}
                alt={image.alt}
                sizes={image.sizes}
                unoptimized={image.unoptimized}
                fill
                className={cn(
                  "object-cover",
                  zoomOnHover &&
                    "motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover/image:scale-[1.035] md:motion-safe:group-active/image:scale-[1.035]",
                )}
              />
            )}

            {image && hoverImage && (
              <Image
                src={hoverImage.src}
                alt=""
                aria-hidden="true"
                sizes={hoverImage.sizes ?? image.sizes}
                unoptimized={hoverImage.unoptimized}
                fill
                className="pointer-events-none object-cover opacity-0 transition-opacity duration-500 ease-out group-hover/image:opacity-100 group-focus-within/image:opacity-100 motion-reduce:transition-none md:group-active/image:opacity-100"
              />
            )}
          </div>
          {badges && badges.length > 0 && (
            <div className="absolute top-2.5 left-0 flex max-w-full flex-col items-start gap-1">
              {badges.map(({ label, ...badge }) => (
                <Badge
                  key={label}
                  {...badge}
                  className="max-w-full"
                  title={label}
                >
                  <span className="truncate">{label}</span>
                </Badge>
              ))}
            </div>
          )}
        </ProductCardLink>
        {actions && (
          <div className="absolute right-0 bottom-0 flex pointer-events-none translate-x-[49px] flex-col gap-1 opacity-0 transition-[translate,opacity] duration-500 ease-out group-hover/card:pointer-events-auto group-hover/card:translate-x-0 group-hover/card:opacity-100 group-focus-within/card:pointer-events-auto group-focus-within/card:translate-x-0 group-focus-within/card:opacity-100 motion-reduce:transition-none [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:translate-x-0 [@media(hover:none)]:opacity-100">
            {actions}
          </div>
        )}
      </div>

      <div
        data-card-slot={alignRows ? "body" : undefined}
        className="flex min-w-0 flex-col gap-2"
      >
        <ProductCardLink
          href={href}
          alignRows={alignRows}
          className="flex min-w-0 flex-col gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-primary"
        >
          <div
            data-card-slot={alignRows ? "identity" : undefined}
            className="flex min-w-0 flex-col gap-1"
          >
            {brand && (
              <p
                data-card-slot={alignRows ? "vendor" : undefined}
                className="font-sans text-ui-sm break-words text-text-subtle"
              >
                {brand}
              </p>
            )}
            <Title
              data-card-slot={alignRows ? "title" : undefined}
              className={cn(
                titleTypography ?? "font-body text-body-semibold",
                "wrap-break-word text-primary-background",
                titleClassName,
              )}
              title={titleClassName ? title : undefined}
            >
              {title}
            </Title>
            {rating && (
              <ProductRating
                {...rating}
                countColor={reviewCountColor}
                alignRows={alignRows}
              />
            )}
          </div>

          <div
            data-card-slot={alignRows ? "price" : undefined}
            className="flex min-h-7 flex-wrap items-center gap-x-2 font-sans text-ui-base-medium text-text-main"
          >
            <span className={priceClassName}>{price}</span>
            {compareAtPrice && (
              <del className="font-normal text-text-subtle">
                {compareAtPrice}
              </del>
            )}
          </div>
        </ProductCardLink>

        {swatches && swatches.length > 0 && (
          <ul
            data-card-slot={alignRows ? "swatches" : undefined}
            className="flex flex-wrap gap-2 px-0.5"
          >
            {swatches.map(({ label, color, image: swatchImage, selected }) => {
              let className = cn(
                "inline-flex min-h-6 items-center justify-center rounded-sm border px-[3px] py-1 transition-colors duration-200 motion-reduce:transition-none",
                selected ? "border-border-primary" : "border-transparent",
              );
              let sample =
                color || swatchImage ? (
                  <span
                    className={cn(
                      "block w-7 rounded-sm bg-contain bg-center bg-no-repeat",
                      swatchImage ? "h-7" : "h-2.5",
                    )}
                    style={{
                      backgroundColor: color,
                      backgroundImage: swatchImage
                        ? `url("${swatchImage}")`
                        : undefined,
                    }}
                    aria-hidden="true"
                  />
                ) : (
                  <span className="px-1 font-sans text-ui-sm">{label}</span>
                );

              return (
                <li key={label}>
                  {onSwatchSelect ? (
                    <button
                      type="button"
                      className={cn(
                        className,
                        "cursor-pointer transition-[border-color,transform] duration-200 ease-out active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none motion-reduce:active:scale-100",
                      )}
                      aria-label={label}
                      aria-pressed={Boolean(selected)}
                      title={label}
                      onClick={() => onSwatchSelect(label)}
                    >
                      {sample}
                    </button>
                  ) : (
                    <span className={className}>
                      {(color || swatchImage) && (
                        <span className="sr-only">{label}</span>
                      )}
                      {sample}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {availabilityLabel && (
          <p
            data-card-slot={alignRows ? "availability" : undefined}
            className="font-sans text-ui-sm text-information"
            style={availabilityColor ? { color: availabilityColor } : undefined}
          >
            {availabilityLabel}
          </p>
        )}
      </div>
    </article>
  );
}
