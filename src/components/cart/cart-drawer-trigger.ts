import type { MouseEvent } from "react";
import { CART_PAGE_PATH } from "@/lib/storefront/cart-paths";
import { studioParams } from "@/lib/weaverse/studio-params";

export const CART_DRAWER_ID = "storefront-cart-drawer";

export function cartPageHref() {
  let query = new URLSearchParams(
    studioParams(new URLSearchParams(location.search)),
  );
  return query.size ? `${CART_PAGE_PATH}?${query}` : CART_PAGE_PATH;
}

function canOpenCart() {
  let params = new URLSearchParams(location.search);
  return (
    !params.has("isDesignMode") &&
    !params.has("sectionType") &&
    !params.has("isPreviewMode") &&
    !params.has("weaverseDraftItem") &&
    !params.has("__weaverseDraftItem") &&
    Boolean(window.Shopify?.actions?.updateCart)
  );
}

function openCartDrawer(trigger?: HTMLAnchorElement) {
  let drawer = document.getElementById(CART_DRAWER_ID);
  if (
    !canOpenCart() ||
    !(drawer instanceof HTMLDialogElement) ||
    typeof drawer.showModal !== "function" ||
    drawer.dataset.ready !== "true"
  )
    return false;
  if (!drawer.open) {
    trigger?.focus({ preventScroll: true });
    drawer.showModal();
  }
  return true;
}

export function openCartFromLink(event: MouseEvent<HTMLAnchorElement>) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return;
  if (openCartDrawer(event.currentTarget)) event.preventDefault();
}

async function handleOpenCart() {
  if (!openCartDrawer()) location.assign(cartPageHref());
}

let configuredAction:
  | NonNullable<Window["Shopify"]>["actions"]["openCart"]
  | undefined;

export function connectCartDrawerAction() {
  function configure() {
    let action = window.Shopify?.actions?.openCart;
    if (action && action !== configuredAction) {
      if (action.configure({ handler: handleOpenCart }) !== false)
        configuredAction = action;
    }
  }
  configure();
  document.addEventListener("DOMContentLoaded", configure, { once: true });
  window.addEventListener("load", configure, { once: true });
  return () => {
    document.removeEventListener("DOMContentLoaded", configure);
    window.removeEventListener("load", configure);
  };
}
