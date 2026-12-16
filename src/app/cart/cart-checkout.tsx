"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import { Button } from "@/components/ui/button";
import {
  useCart,
  useGiftCardUpdates,
} from "@/lib/storefront/shopify/cart-client";
import { tryParseUrl } from "@/lib/url";

export function CartCheckout({ drawer = false }: { drawer?: boolean }) {
  let { t } = useTranslation();
  let checkoutUrl = useCart((state) => state.data.checkoutUrl);
  let cartPending = useCart(
    (state) =>
      state.pending.cost === true ||
      state.pending.note ||
      state.revalidating === true,
  );
  let { pending: giftCardPending } = useGiftCardUpdates();
  let pending = cartPending || giftCardPending;
  let url = tryParseUrl(checkoutUrl ?? "");
  let label = t(drawer ? "cart.drawerCheckout" : "cart.checkout");
  let className = drawer
    ? "cart-drawer-cta min-h-[49px] py-3"
    : "min-h-[49px] py-3";
  if (pending || url?.protocol !== "https:" || url.username || url.password) {
    return (
      <Button
        disabled
        fullWidth
        aria-busy={pending}
        data-cart-checkout
        className={className}
      >
        {pending ? label : t("cart.checkoutUnavailable")}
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
