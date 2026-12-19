"use client";

import { formatMoney } from "@shopify/hydrogen";
import { useTranslation } from "@weaverse/hydrogen/next";
import Image from "next/image";
import Link from "@/components/storefront-link";
import { type ReactNode, type Ref, useContext } from "react";
import { Icon } from "@/components/icon";
import { BreadcrumbList } from "@/components/ui/breadcrumb-list";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { storefrontImageUrl } from "@/lib/storefront/image";
import { resolveHeading } from "@/sections/heading-level";
import { elementAttributes } from "@/sections/weaverse-element";
import { PRODUCT_NAVIGATION, useProductDetail } from "./context";
import type { BlockProps } from "./index";

export function useProductLabels() {
  let { t } = useTranslation();
  return (key: keyof typeof STATIC_CONTENT.mainProduct) => {
    let path = `mainProduct.${key}`;
    let translated = t(path).trim();
    return translated && translated !== path
      ? translated
      : STATIC_CONTENT.mainProduct[key];
  };
}

export function ProductBreadcrumb({ className, ref, ...rest }: BlockProps) {
  let product = useProductDetail();
  let label = useProductLabels();
  return (
    <nav
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("soundx-mp-breadcrumb", className)}
      aria-label={label("breadcrumb")}
    >
      {product && (
        <BreadcrumbList home={label("home")} current={product.title}>
          {product.collection && (
            <li>
              <Link href={product.collection.href}>
                {product.collection.title}
              </Link>
            </li>
          )}
        </BreadcrumbList>
      )}
    </nav>
  );
}

export function ProductTitle({
  className,
  headingLevel,
  ref,
  ...rest
}: BlockProps & { headingLevel?: string }) {
  let product = useProductDetail();
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h1",
    "soundx-mp-title-text",
  );
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-title", className)}
    >
      {product?.vendor && <p>{product.vendor}</p>}
      {product?.title && (
        <Heading className={typography}>{product.title}</Heading>
      )}
    </div>
  );
}

export function ProductPrice({ className, ref, ...rest }: BlockProps) {
  let variant = useProductDetail()?.selected;
  let locale = "en-US";
  let label = useProductLabels();
  let compare = variant?.compareAtPrice;
  let sale =
    variant &&
    compare &&
    compare.currencyCode === variant.price.currencyCode &&
    Number(compare.amount) > Number(variant.price.amount);
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-price", className)}
      aria-live="polite"
    >
      {variant && (
        <>
          {sale && <span className="sr-only">{label("salePrice")}</span>}
          <span>{formatMoney(variant.price, { locale }).toString()}</span>
          {sale && compare && (
            <>
              <span className="sr-only">{label("regularPrice")}</span>
              <s>{formatMoney(compare, { locale }).toString()}</s>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function ProductSummary({ className, ref, ...rest }: BlockProps) {
  let summary = useProductDetail()?.summary;
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-summary", className)}
    >
      {summary && <p>{summary}</p>}
    </div>
  );
}

export function ProductAvailability({ className, ref, ...rest }: BlockProps) {
  let product = useProductDetail();
  let label = useProductLabels();
  let variant = product?.selected;
  let inStock = variant?.availableForSale && !variant.currentlyNotInStock;
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={className}
      aria-live="polite"
    >
      {product && (
        <span className="soundx-mp-stock" data-in-stock={inStock || undefined}>
          {inStock && <Icon name="check" size={14} />}
          {label(
            !variant
              ? "unavailable"
              : !variant.availableForSale
                ? "soldOut"
                : inStock
                  ? "inStock"
                  : "backorder",
          )}
        </span>
      )}
    </div>
  );
}

export function ProductDisclosure({
  label,
  open,
  children,
}: {
  label: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="disclosure-motion" open={open}>
      <summary>
        {label}
        <Icon name="chevron-up" size={16} />
      </summary>
      {children}
    </details>
  );
}

export function ProductDescription({
  className,
  label,
  ref,
  ...rest
}: BlockProps & { label?: string }) {
  let description = useProductDetail()?.description;
  let text = useProductLabels();
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-description soundx-mp-disclosure", className)}
    >
      {description && (
        <ProductDisclosure label={label?.trim() || text("description")}>
          <p>{description}</p>
        </ProductDisclosure>
      )}
    </div>
  );
}

export function ProductOptions({ className, ref, ...rest }: BlockProps) {
  let product = useProductDetail();
  let label = useProductLabels();
  let navigation = useContext(PRODUCT_NAVIGATION);
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-options", className)}
      aria-busy={navigation?.pending || undefined}
    >
      {product?.options.map(({ name, values }) => (
        <fieldset key={name}>
          <legend>
            {name}:{" "}
            <span>{values.find(({ selected }) => selected)?.value}</span>
          </legend>
          <div className="soundx-mp-values">
            {values.map(({ value, href, available, selected, swatch }) => {
              let chip = swatch?.image || swatch?.color;
              let content = chip ? (
                <>
                  {swatch?.image ? (
                    <Image
                      width={24}
                      height={24}
                      unoptimized
                      src={storefrontImageUrl(swatch.image, 48)}
                      alt=""
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="soundx-mp-color"
                      style={{ backgroundColor: swatch?.color ?? undefined }}
                    />
                  )}
                  <span className="sr-only">{value}</span>
                </>
              ) : (
                value
              );
              let classes = cn("soundx-mp-value", chip && "soundx-mp-swatch");
              if (!href)
                return (
                  <button
                    className={classes}
                    disabled
                    type="button"
                    key={value}
                  >
                    {content}
                    <span className="sr-only"> ({label("unavailable")})</span>
                  </button>
                );
              return (
                <Link
                  className={classes}
                  key={value}
                  href={href}
                  scroll={false}
                  replace
                  prefetch={false}
                  aria-current={selected ? "true" : undefined}
                  data-available={available}
                  onNavigate={
                    navigation
                      ? (event) => {
                          event.preventDefault();
                          if (!selected) navigation.navigate(href);
                        }
                      : undefined
                  }
                >
                  {content}
                  {!available && (
                    <span className="sr-only"> ({label("soldOut")})</span>
                  )}
                </Link>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

export function ProductShipping({
  className,
  note,
  ref,
  ...rest
}: BlockProps & { note?: string }) {
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-shipping", className)}
    >
      {note?.trim() && (
        <p>
          <Icon name="shopping-bag" size={18} />
          {note}
        </p>
      )}
    </div>
  );
}
