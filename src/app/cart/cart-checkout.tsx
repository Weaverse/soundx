"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import { useMarketChange } from "@/components/market/market-provider";
import { Button } from "@/components/ui/button";
import {
  useCart,
  useCartMarketMismatch,
  useCartUpdatesPending,
} from "@/lib/storefront/shopify/cart-client";
import { tryParseUrl } from "@/lib/url";

export function CartCheckout({ drawer = false }: { drawer?: boolean }) {
  let { t } = useTranslation();
  let checkoutUrl = useCart((state) => state.data.checkoutUrl);
  let hasItems = useCart((state) => state.data.totalQuantity > 0);
  let cartPending = useCartUpdatesPending();
  let { pending: changingMarket } = useMarketChange();
  let mismatch = useCartMarketMismatch();
  let pending = cartPending || changingMarket;
  let url = tryParseUrl(checkoutUrl ?? "");
  let label = t(drawer ? "cart.drawerCheckout" : "cart.checkout");
  let className = drawer
    ? "cart-drawer-cta min-h-[49px] py-3"
    : "min-h-[49px] py-3";
  if (
    pending ||
    mismatch ||
    !hasItems ||
    url?.protocol !== "https:" ||
    url.username ||
    url.password
  ) {
    return (
      <Button
        disabled
        fullWidth
        aria-busy={pending}
        data-cart-checkout
        className={className}
      >
        {pending
          ? label
          : t(
              mismatch
                ? "cart.checkoutMarketMismatch"
                : hasItems
                  ? "cart.checkoutUnavailable"
                  : "cart.checkoutNoItems",
            )}
      </Button>
    );
  }

  return (
    <Button
      href={url.href}
      fullWidth
      prefetch={false}
      rel="external nofollow"
      data-cart-checkout
      className={className}
    >
      {label}
    </Button>
  );
}
