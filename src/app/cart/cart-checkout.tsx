"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/storefront/shopify/cart-client";
import { tryParseUrl } from "@/lib/url";

export function CartCheckout() {
  let { t } = useTranslation();
  let checkoutUrl = useCart((state) => state.data.checkoutUrl);
  let pending = useCart(
    (state) =>
      state.pending.cost === true ||
      state.pending.note ||
      state.revalidating === true,
  );
  let url = tryParseUrl(checkoutUrl ?? "");
  if (pending || url?.protocol !== "https:" || url.username || url.password) {
    return (
      <Button
        disabled
        fullWidth
        aria-busy={pending}
        data-cart-checkout
        className="min-h-[49px] py-3"
      >
        {pending ? t("cart.checkout") : t("cart.checkoutUnavailable")}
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
      className="min-h-[49px] py-3"
    >
      {t("cart.checkout")}
    </Button>
  );
}
