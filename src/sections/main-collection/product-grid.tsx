import { useTranslation } from "@weaverse/hydrogen/next";
import {
  type CSSProperties,
  type Ref,
  useCallback,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";

import { CatalogGrid } from "@/components/catalog-grid";
import { Icon, type IconName } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/ui/product-card";
import { SearchSpinner } from "@/components/ui/search-spinner";
import { cn } from "@/lib/cn";
import type { formatProductCard } from "@/lib/storefront/shopify/product-card";
import { useCollectionCard } from "@/sections/collection/use-collection-card";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";

import { MAIN_COLLECTION_CONTEXT } from "./data-context";
import { MainCollectionPagination, PAGINATION_CONTEXT } from "./pagination";
import { GRID_DEFAULTS } from "./schema";
import "./main-collection.css";

const ACTIONS = [
  ["shopping-bag", "collection.addToCart"],
  ["eye", "collection.quickView"],
  ["layout-columns", "collection.compare"],
] satisfies [IconName, string][];

function MainCollectionCard({
  product,
  bestSeller,
}: {
  product: ReturnType<typeof formatProductCard>;
  bestSeller: boolean;
}) {
  let { t } = useTranslation();
  let { card, variant, available, quantity } = useCollectionCard(product);
  let availabilityLabel = t(
    available ? "collection.available" : "collection.unavailable",
  );
  if (available && quantity != null && quantity > 0) {
    availabilityLabel = t(
      quantity === 1
        ? "mainCollection.stockOne"
        : "mainCollection.stockQuantity",
      { quantity },
    );
  }

  return (
    <ProductCard
      {...card}
      href={product.href}
      title={product.title}
      titleAs="h2"
      brand={product.vendor}
      rating={product.rating}
      compareAtPrice={variant ? card.compareAtPrice : product.compareAtPrice}
      availabilityLabel={availabilityLabel}
      badges={
        bestSeller
          ? [
              {
                label: t("mainCollection.bestSeller"),
                variant: "custom",
                backgroundColor: "var(--color-primary-background)",
                textColor: "var(--color-text-inverse)",
              },
            ]
          : undefined
      }
      actions={ACTIONS.map(([icon, key]) => (
        <Button
          key={icon}
          size="icon"
          disabled
          aria-label={t(key)}
          title={t(key)}
          className="rounded-md disabled:opacity-100"
        >
          <Icon name={icon} size={16} strokeWidth={1.5} />
        </Button>
      ))}
    />
  );
}

type ProductGridProps = WeaverseElementProps & {
  desktopColumns?: number | string;
  tabletColumns?: number | string;
  mobileColumns?: number | string;
  emptyStateText?: string;
  emptyState?: string;
  loadMoreAlignment?: string;
  bestSellerProducts?: unknown;
  ref?: Ref<HTMLDivElement>;
};

function columnCount(
  value: number | string,
  min: number,
  max: number,
  fallback: string,
) {
  let count = Number(value);
  return Number.isInteger(count) && count >= min && count <= max
    ? count
    : Number(fallback);
}

function productGid(value: unknown) {
  let id =
    typeof value === "object" && value !== null && "id" in value
      ? value.id
      : value;
  // Studio's resource picker saves a numeric ID; Shopify cards use a Product GID.
  if (typeof id === "number" && Number.isSafeInteger(id) && id > 0) {
    return `gid://shopify/Product/${id}`;
  }
  return typeof id === "string" && /^gid:\/\/shopify\/Product\/\d+$/.test(id)
    ? id
    : undefined;
}

export default function ProductGrid(props: ProductGridProps) {
  let pagination = useContext(PAGINATION_CONTEXT);
  if (pagination) return <ProductGridContent {...props} />;

  return (
    <MainCollectionPagination>
      <ProductGridContent {...props} />
    </MainCollectionPagination>
  );
}

function ProductGridContent({
  desktopColumns = GRID_DEFAULTS.desktopColumns,
  tabletColumns = GRID_DEFAULTS.tabletColumns,
  mobileColumns = GRID_DEFAULTS.mobileColumns,
  bestSellerProducts = GRID_DEFAULTS.bestSellerProducts,
  emptyStateText,
  emptyState,
  loadMoreAlignment = GRID_DEFAULTS.loadMoreAlignment,
  className,
  ref,
  ...rest
}: ProductGridProps) {
  let { t } = useTranslation();
  let data = useContext(MAIN_COLLECTION_CONTEXT);
  let pagination = useContext(PAGINATION_CONTEXT);
  let motion = pagination?.motion;
  let resultKey = pagination?.resultKey;
  let isStoredEntry = pagination?.isStoredEntry;
  let hasResults = data?.status === "ready" && data.products.length > 0;
  let root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);

  useLayoutEffect(() => {
    if (!resultKey || !hasResults || isStoredEntry?.()) return;
    let preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;

    // Animate only the nodes present at this commit. A later append gets its
    // own slot animation even if the original results are still fading in.
    let cards = root.current?.querySelectorAll<HTMLElement>(
      ":scope > .soundx-main-collection__cards > .soundx-main-collection__card-slot:not([data-appended])",
    );
    let animations = Array.from(cards ?? [], (card) =>
      card.animate([{ opacity: 0.82 }, { opacity: 1 }], {
        duration: 180,
        easing: "ease-out",
      }),
    );
    function cancelEntrance() {
      for (let animation of animations) animation.cancel();
    }

    preference.addEventListener("change", cancelEntrance);
    return () => {
      preference.removeEventListener("change", cancelEntrance);
      cancelEntrance();
    };
  }, [resultKey, hasResults, isStoredEntry]);

  let firstAppended = useRef<HTMLDivElement>(null);
  let removedWithFocus = useRef<HTMLAnchorElement | null>(null);
  let loadMoreRef = useCallback((link: HTMLAnchorElement | null) => {
    if (!link) return;
    return () => {
      // React detaches the ref before removing the focused anchor.
      removedWithFocus.current = document.activeElement === link ? link : null;
    };
  }, []);

  useLayoutEffect(() => {
    let removed = removedWithFocus.current;
    removedWithFocus.current = null;
    let card = firstAppended.current;
    if (
      card &&
      removed &&
      motion?.trigger === removed &&
      document.activeElement === document.body
    ) {
      (card.querySelector<HTMLAnchorElement>("a[href]") ?? card).focus({
        preventScroll: true,
      });
    }
  });
  let copy =
    data?.scope === "catalog"
      ? "allProducts"
      : data?.scope === "search"
        ? "search"
        : "mainCollection";
  let isSearch = data?.scope === "search";
  let bestSellers = new Set(
    Array.isArray(bestSellerProducts)
      ? bestSellerProducts.map(productGid).filter((id) => id !== undefined)
      : [],
  );

  return (
    <div
      {...elementAttributes(rest)}
      ref={root}
      className={cn("soundx-main-collection__product-grid", className)}
      style={
        {
          "--desktop-columns": columnCount(
            desktopColumns,
            2,
            4,
            GRID_DEFAULTS.desktopColumns,
          ),
          "--tablet-columns": columnCount(
            tabletColumns,
            2,
            3,
            GRID_DEFAULTS.tabletColumns,
          ),
          "--mobile-columns": columnCount(
            mobileColumns,
            1,
            2,
            GRID_DEFAULTS.mobileColumns,
          ),
        } as CSSProperties
      }
    >
      {data?.status === "ready" ? (
        <>
          <CatalogGrid
            products={data.products}
            className="soundx-main-collection__cards"
            empty={
              <p>
                {data.filters?.chips.length
                  ? t("mainCollection.filteredEmpty")
                  : (emptyState ??
                    (emptyStateText?.trim() || t(`${copy}.empty`)))}
              </p>
            }
            renderProduct={(product) => {
              let delay = motion?.delays.get(product.id);
              let first = !data.nextHref && motion?.firstId === product.id;
              return (
                <div
                  key={product.id}
                  ref={first ? firstAppended : undefined}
                  tabIndex={first ? -1 : undefined}
                  className="soundx-main-collection__card-slot"
                  data-appended={delay !== undefined ? "" : undefined}
                  style={
                    delay === undefined
                      ? undefined
                      : ({
                          "--collection-card-delay": `${delay}ms`,
                        } as CSSProperties)
                  }
                >
                  <MainCollectionCard
                    product={product}
                    bestSeller={bestSellers.has(product.id)}
                  />
                </div>
              );
            }}
          />
          {data.nextHref && (
            <div
              className={cn(
                "mt-9 flex",
                isSearch
                  ? "flex-col items-center"
                  : loadMoreAlignment === "left"
                    ? "justify-start"
                    : loadMoreAlignment === "right"
                      ? "justify-end"
                      : "justify-center",
              )}
            >
              <Button
                ref={loadMoreRef}
                href={data.nextHref}
                rel="next"
                prefetch={false}
                data-load-more=""
                onClick={pagination?.append}
                aria-disabled={pagination?.loading || undefined}
                aria-label={isSearch ? t("mainCollection.loadMore") : undefined}
                variant="secondary"
                withBorder={false}
                className="max-w-full uppercase"
              >
                {isSearch ? (
                  <span aria-hidden="true" className="grid">
                    <span
                      className={cn(
                        "col-start-1 row-start-1",
                        pagination?.loading && "invisible",
                      )}
                    >
                      {t("mainCollection.loadMore")}
                    </span>
                    <span
                      className={cn(
                        "col-start-1 row-start-1 flex items-center justify-center gap-2",
                        !pagination?.loading && "invisible",
                      )}
                    >
                      {pagination?.loading ? (
                        <SearchSpinner />
                      ) : (
                        <span className="size-4 shrink-0" />
                      )}
                      {t("mainCollection.loading")}
                    </span>
                  </span>
                ) : (
                  t(
                    pagination?.loading
                      ? "mainCollection.loading"
                      : "mainCollection.loadMore",
                  )
                )}
              </Button>
              {isSearch && pagination?.error && (
                <p
                  role="alert"
                  data-search-load-more-error=""
                  className="mt-3 w-fit max-w-[min(100%,480px)] wrap-anywhere rounded-md border border-border-subtle bg-background px-4 py-2 text-center font-sans text-ui-base text-text-main"
                >
                  {t("mainCollection.loadMoreError")}
                </p>
              )}
            </div>
          )}
          <span role="status" className="sr-only">
            {pagination?.loading ? t("mainCollection.loading") : ""}
          </span>
          {!isSearch && pagination?.error && (
            <p role="alert">{t("mainCollection.loadMoreError")}</p>
          )}
        </>
      ) : (
        <p role={data?.scope === "search" ? "alert" : undefined}>
          {t(data ? `${copy}.error` : "mainCollection.preview")}
        </p>
      )}
    </div>
  );
}

export { productGridSchema as schema } from "./schema";
