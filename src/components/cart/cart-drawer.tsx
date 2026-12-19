"use client";

import { useThemeSettings, useTranslation } from "@weaverse/hydrogen/next";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { CartCheckout } from "@/app/cart/cart-checkout";
import { CartDiscountCodes } from "@/app/cart/cart-discounts";
import { CartItems } from "@/app/cart/cart-lines";
import { cartMoney } from "@/app/cart/cart-money";
import { CartPaymentMarks } from "@/app/cart/order-summary";
import { Icon } from "@/components/icon";
import Link from "@/components/storefront-link";
import { BUTTON_INTERACTION, Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { CART_PAGE_PATH } from "@/lib/storefront/cart-paths";
import {
  useCart,
  useCartUnavailable,
} from "@/lib/storefront/shopify/cart-client";
import type { CartThemeSettings } from "@/lib/weaverse/settings/cart";
import { CART_EDITOR_ID, CartDrawerEditor } from "./cart-drawer-editor";
import { freeShippingProgress } from "./cart-drawer-state";
import { CART_DRAWER_ID, connectCartDrawerAction } from "./cart-drawer-trigger";
import { CartGiftCards } from "./cart-gift-cards";
import { useCartLinePresence } from "./cart-line-motion";
import "./cart-drawer.css";

const EDITOR_ICONS = {
  note: "pencil",
  discount: "ticket",
  giftCard: "gift",
} as const;
type Editor = keyof typeof EDITOR_ICONS;

export function CartDrawer() {
  let { t } = useTranslation();
  let settings = useThemeSettings<CartThemeSettings>();
  let dialog = useRef<HTMLDialogElement>(null);
  let closeButton = useRef<HTMLButtonElement>(null);
  let editorTrigger = useRef<HTMLButtonElement | null>(null);
  let composing = useRef(false);
  let clickCatcher = useRef<HTMLDivElement>(null);
  let outsidePress = useRef<{
    pointerId: number;
    target: EventTarget;
    released: boolean;
  } | null>(null);
  let [editor, setEditor] = useState<{
    kind: Editor;
    key: number;
    open: boolean;
  }>();
  let data = useCart((state) => state.data);
  let loading = useCart((state) => state.loading);
  let unavailable = useCartUnavailable();
  let pricesPending = useCart((state) =>
    Boolean(state.pending.cost || state.revalidating),
  );
  let [confirmed, setConfirmed] = useState(data);
  let presence = useCartLinePresence(data.lines.nodes);
  if (!pricesPending && data !== confirmed) setConfirmed(data);

  let hasLines =
    presence.rows.length > 0 ||
    (pricesPending && confirmed.lines.nodes.length > 0);
  let showSummary = hasLines && !loading && !unavailable;
  let noteEnabled = settings.cartEnableDeliveryNote !== false;
  let discountEnabled = settings.cartEnableDiscountCode !== false;
  let giftCardEnabled = settings.cartEnableGiftCard === true;
  let enabledEditors = {
    note: noteEnabled,
    discount: discountEnabled,
    giftCard: giftCardEnabled,
  };
  let editorOpen = Boolean(
    editor?.open && showSummary && enabledEditors[editor.kind],
  );
  let progress =
    data.lines.nodes.length && confirmed.lines.nodes.length
      ? freeShippingProgress(settings, confirmed.cost?.subtotalAmount)
      : null;

  useEffect(() => {
    let element = dialog.current;
    if (!element) return;
    element.dataset.ready = "true";
    let disconnect = connectCartDrawerAction();
    let viewport = window.visualViewport;
    function syncViewport() {
      if (!element || !viewport) return;
      element.style.setProperty("--cart-viewport-width", `${viewport.width}px`);
      element.style.setProperty(
        "--cart-viewport-right",
        `${Math.max(0, window.innerWidth - viewport.width - viewport.offsetLeft)}px`,
      );
      element.style.setProperty(
        "--cart-viewport-height",
        `${viewport.height}px`,
      );
      element.style.setProperty(
        "--cart-viewport-top",
        `${viewport.offsetTop}px`,
      );
    }
    syncViewport();
    element.addEventListener("beforetoggle", syncViewport);
    viewport?.addEventListener("resize", syncViewport);
    viewport?.addEventListener("scroll", syncViewport);
    return () => {
      delete element.dataset.ready;
      disconnect();
      element.removeEventListener("beforetoggle", syncViewport);
      viewport?.removeEventListener("resize", syncViewport);
      viewport?.removeEventListener("scroll", syncViewport);
    };
  }, []);

  let closeEditor = useCallback((key?: number) => {
    setEditor((current) =>
      current?.open && (key === undefined || key === current.key)
        ? { ...current, open: false }
        : current,
    );
  }, []);
  let editorKey = editor?.key;
  let closeCurrentEditor = useCallback(
    () => closeEditor(editorKey),
    [closeEditor, editorKey],
  );

  useLayoutEffect(() => {
    if (editorOpen) return;
    composing.current = false;
    if (!editorTrigger.current) return;
    let trigger = editorTrigger.current;
    editorTrigger.current = null;
    if (dialog.current?.open) {
      (trigger.isConnected ? trigger : closeButton.current)?.focus({
        preventScroll: true,
      });
    }
    if (editor?.open) closeEditor();
  }, [closeEditor, editor, editorOpen]);

  function openEditor(kind: Editor, trigger: HTMLButtonElement) {
    editorTrigger.current = trigger;
    setEditor((current) => ({
      kind,
      key: (current?.key ?? 0) + 1,
      open: true,
    }));
  }

  function closeDrawer() {
    editorTrigger.current = null;
    dialog.current?.close();
    closeEditor();
  }

  function editorButton(kind: Editor, label: string) {
    return (
      <button
        type="button"
        className={cn(
          "inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-xs text-sm hover:text-text-muted",
          BUTTON_INTERACTION,
        )}
        aria-haspopup="dialog"
        aria-expanded={editorOpen && editor?.kind === kind}
        aria-controls={editor ? CART_EDITOR_ID : undefined}
        onClick={(event) => openEditor(kind, event.currentTarget)}
      >
        <Icon
          name={EDITOR_ICONS[kind]}
          size={16}
          className="text-text-subtle"
        />
        <span className="underline underline-offset-2">{label}</span>
      </button>
    );
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Only handles the pointer backdrop. Native cancel handles Escape.
    <dialog
      id={CART_DRAWER_ID}
      ref={dialog}
      aria-labelledby="cart-drawer-title"
      closedby="closerequest"
      onClose={() => {
        editorTrigger.current = null;
        closeEditor();
      }}
      onCancel={(event) => {
        if (composing.current || editorOpen) {
          event.preventDefault();
          if (!composing.current) closeEditor();
        }
      }}
      onCompositionStart={() => {
        composing.current = true;
      }}
      onCompositionEnd={() => {
        composing.current = false;
      }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        outsidePress.current =
          event.target === event.currentTarget ||
          event.target === clickCatcher.current
            ? {
                pointerId: event.pointerId,
                target: event.target,
                released: false,
              }
            : null;
      }}
      onPointerUp={(event) => {
        let press = outsidePress.current;
        if (!press || press.pointerId !== event.pointerId) return;
        // Touch can implicitly capture the pointer at its start target.
        // Hit-test the release coordinates before accepting the synthetic click.
        let { clientX, clientY, currentTarget } = event;
        if (press.target === currentTarget) {
          let { left, right, top, bottom } =
            currentTarget.getBoundingClientRect();
          press.released =
            clientX < left ||
            clientX >= right ||
            clientY < top ||
            clientY >= bottom;
        } else {
          press.released =
            document.elementFromPoint(clientX, clientY) === press.target;
        }
      }}
      onPointerCancel={(event) => {
        if (outsidePress.current?.pointerId === event.pointerId)
          outsidePress.current = null;
      }}
      onClick={(event) => {
        let press = outsidePress.current;
        outsidePress.current = null;
        if (!press?.released || press.target !== event.target) return;
        if (editorOpen) {
          event.preventDefault();
          event.stopPropagation();
          closeEditor();
        } else if (event.target === event.currentTarget) {
          closeDrawer();
        }
      }}
    >
      <div className="cart-drawer-layout" inert={editorOpen}>
        <header className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
          <h2 id="cart-drawer-title" className="text-xl/[30px] font-medium">
            {t("cart.breadcrumbCurrent")}
          </h2>
          <button
            ref={closeButton}
            type="button"
            aria-label={t("cart.closeDrawer")}
            onClick={closeDrawer}
            className={cn(
              "grid size-8 cursor-pointer place-items-center rounded-sm hover:bg-surface-subtle",
              BUTTON_INTERACTION,
            )}
          >
            <Icon name="x" size={24} />
          </button>
        </header>
        <div className="cart-drawer-body">
          {unavailable ? (
            <div className="grid justify-items-start gap-3">
              <p role="alert">{t("cart.loadError")}</p>
              <Link href={CART_PAGE_PATH} className="underline">
                {t("cart.visitCart")}
              </Link>
            </div>
          ) : loading ? (
            <p role="status">{t("cart.loading")}</p>
          ) : (
            <>
              {progress && (
                <div className="grid gap-2 pb-5 text-sm">
                  <p aria-live="polite">
                    {progress.remaining > 0
                      ? t("cart.shippingRemaining", {
                          amount:
                            cartMoney({
                              amount: (progress.remaining / 100).toFixed(2),
                              currencyCode: "USD",
                            }) ?? "",
                        })
                      : t("cart.shippingThresholdReached")}
                  </p>
                  <progress
                    className="cart-shipping-progress"
                    aria-label={t("cart.shipping")}
                    value={progress.percent}
                    max={100}
                  />
                </div>
              )}
              <CartItems
                drawer
                presence={presence}
                pricesPending={pricesPending}
                confirmedLines={confirmed.lines.nodes}
                settings={settings}
                suppressEmpty={
                  pricesPending && confirmed.lines.nodes.length > 0
                }
              />
            </>
          )}
        </div>
        {showSummary && (
          <footer className="cart-drawer-summary">
            {(noteEnabled || discountEnabled || giftCardEnabled) && (
              <div className="cart-drawer-summary-actions grid gap-2">
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {noteEnabled && editorButton("note", t("cart.drawerNote"))}
                  {discountEnabled &&
                    editorButton("discount", t("cart.drawerDiscount"))}
                  {giftCardEnabled &&
                    editorButton("giftCard", t("cart.giftCard"))}
                </div>
                {discountEnabled && <CartDiscountCodes />}
                {giftCardEnabled && <CartGiftCards />}
              </div>
            )}
            <div
              aria-busy={pricesPending}
              className="grid gap-1 aria-busy:opacity-60"
            >
              <div className="flex flex-wrap justify-between gap-x-3 font-medium">
                <span>{t("cart.subtotal")}</span>
                <span className="text-xl leading-none">
                  {cartMoney(confirmed.cost?.subtotalAmount) ??
                    t("cart.noDiscount")}
                </span>
              </div>
              <p className="text-xs text-text-muted">
                {t("cart.checkoutShippingTax")}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                href={CART_PAGE_PATH}
                variant="outlined"
                prefetch={false}
                fullWidth
                onNavigate={closeDrawer}
                className="cart-drawer-cta min-h-[49px] py-3"
              >
                {t("cart.visitCart")}
              </Button>
              <CartCheckout drawer />
            </div>
            {settings.cartShowPaymentIcons !== false && (
              <CartPaymentMarks className="flex flex-wrap items-center justify-center gap-2" />
            )}
          </footer>
        )}
      </div>
      {editorOpen && (
        <div
          ref={clickCatcher}
          className="cart-editor-click-catcher"
          aria-hidden="true"
        />
      )}
      {editor && (
        <CartDrawerEditor
          key={editor.key}
          kind={editor.kind}
          open={editorOpen}
          onClose={closeCurrentEditor}
        />
      )}
    </dialog>
  );
}
