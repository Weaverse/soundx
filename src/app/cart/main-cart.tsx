"use client";

import type { CartDataFromHandlers } from "@shopify/hydrogen";
import { useThemeSettings, useTranslation } from "@weaverse/hydrogen/next";
import Link from "@/components/storefront-link";
import { useState } from "react";
import { useCartLinePresence } from "@/components/cart/cart-line-motion";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import type { CART_HANDLERS } from "@/lib/storefront/shopify/cart";
import {
  useCart,
  useCartUnavailable,
} from "@/lib/storefront/shopify/cart-client";
import type { CartThemeSettings } from "@/lib/weaverse/settings/cart";
import { CartItems, PreviewCartItems } from "./cart-lines";
import { SAMPLE_CART } from "./cart-sample";
import { OrderSummary } from "./order-summary";

export type MainCartData = CartDataFromHandlers<typeof CART_HANDLERS>;

const PREVIEW_CHOICES = [
  ["empty", "cart.previewEmpty"],
  ["sample", "cart.previewSample"],
] as const;

function CartHeading() {
  let { t } = useTranslation();

  return (
    <header className="main-cart-heading grid gap-6 px-page-mobile py-10 md:px-page-tablet lg:px-page-desktop">
      <nav
        aria-label={t("cart.breadcrumb")}
        className="flex h-[21px] items-center gap-2 font-sans text-sm"
      >
        <Link href="/" className="text-text-muted hover:underline">
          {t("cart.home")}
        </Link>
        <Icon
          name="chevron-up"
          size={12}
          className="rotate-90 text-text-muted"
        />
        <span aria-current="page" className="text-text-muted">
          {t("cart.breadcrumbCurrent")}
        </span>
      </nav>
      <h1 className="font-sans text-heading-h4 lg:text-heading-h3">
        {t("cart.heading")}
      </h1>
    </header>
  );
}

export function CartPlaceholder({ error = false }: { error?: boolean }) {
  let { t } = useTranslation();

  return (
    <div data-cart-state={error ? "error" : "loading"}>
      <CartHeading />
      <div className="main-cart-panels">
        <div className="grid gap-4 rounded-sm bg-background p-5 md:rounded-md md:p-6">
          {error ? (
            <>
              <p role="alert">{t("cart.loadError")}</p>
              <a href="/cart" className="w-fit underline underline-offset-2">
                {t("cart.retry")}
              </a>
            </>
          ) : (
            <>
              <p role="status">{t("cart.loading")}</p>
              <div
                aria-hidden="true"
                className="h-20 rounded-sm bg-surface-subtle motion-safe:animate-pulse"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function MainCart({ designMode = false }: { designMode?: boolean }) {
  let unavailable = useCartUnavailable();
  if (unavailable && !designMode) return <CartPlaceholder error />;
  return <CartPanels designMode={designMode} />;
}

function CartPanels({ designMode }: { designMode: boolean }) {
  let { t } = useTranslation();
  let settings = useThemeSettings<CartThemeSettings>();
  let data = useCart((state) => state.data);
  let pricesPending = useCart((state) =>
    Boolean(state.pending.cost || state.revalidating),
  );
  let linesUpdating = useCart((state) => state.pending.lines.size > 0);
  let [confirmed, setConfirmed] = useState(data);
  let presence = useCartLinePresence(data.lines.nodes);

  // An overlapping mutation can publish partial amounts before revalidation.
  if (!pricesPending && data !== confirmed) setConfirmed(data);
  let reconcilingLines = pricesPending && confirmed.lines.nodes.length > 0;
  let hasLines = presence.rows.length > 0 || reconcilingLines;
  let [preview, setPreview] = useState<"empty" | "sample" | null>(() =>
    hasLines ? null : "sample",
  );
  let mode = designMode ? preview : null;
  let showEmpty = mode === "empty" || (!mode && !hasLines && !linesUpdating);

  return (
    <div
      data-main-cart
      data-padding={settings.cartVerticalPadding ?? "default"}
      data-cart-layout={showEmpty ? "empty" : undefined}
    >
      {!showEmpty && <CartHeading />}
      <div className="main-cart-panels">
        {designMode && (
          <fieldset
            data-cart-preview
            className="col-span-full flex min-w-0 flex-wrap gap-2"
          >
            <legend className="sr-only">{t("cart.preview")}</legend>
            {PREVIEW_CHOICES.map(([choice, label]) => (
              <Button
                key={choice}
                type="button"
                size="sm"
                variant={mode === choice ? "primary" : "outlined"}
                aria-pressed={mode === choice}
                onClick={() => setPreview(choice)}
              >
                {t(label)}
              </Button>
            ))}
          </fieldset>
        )}
        {mode ? (
          <PreviewCartItems
            settings={settings}
            lines={mode === "sample" ? SAMPLE_CART.lines : undefined}
          />
        ) : (
          <CartItems
            confirmedLines={confirmed.lines.nodes}
            presence={presence}
            pricesPending={pricesPending}
            settings={settings}
            suppressEmpty={reconcilingLines}
          />
        )}
        {mode === "sample" ? (
          <OrderSummary
            confirmed={SAMPLE_CART.summary}
            pricesPending={false}
            settings={settings}
            sample
          />
        ) : !mode && hasLines ? (
          <OrderSummary
            confirmed={confirmed}
            pricesPending={pricesPending}
            settings={settings}
          />
        ) : null}
      </div>
    </div>
  );
}
