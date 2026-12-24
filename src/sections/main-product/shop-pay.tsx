"use client";

import { getShopPayButtonUrl } from "@shopify/hydrogen";
import Image from "next/image";
import { type Ref, useContext } from "react";
import { BUTTON_INTERACTION } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { elementAttributes } from "@/sections/weaverse-element";
import { useProductLabels } from "./blocks";
import {
  PRODUCT_NAVIGATION,
  PRODUCT_PURCHASE,
  useProductDetail,
} from "./context";
import type { BlockProps } from "./index";

export function ProductShopPay({
  showShopPay,
  className,
  ref,
  ...rest
}: BlockProps & { showShopPay?: boolean }) {
  let purchase = useContext(PRODUCT_PURCHASE);
  let navigation = useContext(PRODUCT_NAVIGATION);
  let variant = useProductDetail()?.selected;
  let copy = useProductLabels();
  if (!showShopPay || !purchase || !variant) return null;

  let quantity = Number(purchase.quantity);
  let canCheckOut =
    purchase.isAvailable &&
    /^gid:\/\/shopify\/ProductVariant\/[1-9]\d*$/.test(variant.id) &&
    !purchase.pending &&
    !navigation?.pending &&
    Number.isSafeInteger(quantity) &&
    quantity > 0 &&
    (purchase.maxQuantity === undefined || quantity <= purchase.maxQuantity);
  let href = canCheckOut
    ? getShopPayButtonUrl({ variants: [{ id: variant.id, quantity }] })
    : null;
  let label = copy("buyWithShopPay");
  let controlClass = cn("soundx-mp-shop-pay", BUTTON_INTERACTION);
  let logo = (
    <Image
      src="/icons/featured-product/shop-pay.png"
      alt=""
      width={67}
      height={16}
      unoptimized
    />
  );

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-shop-pay-block", className)}
    >
      {href ? (
        <a href={href} className={controlClass} aria-label={label}>
          {logo}
        </a>
      ) : (
        <button
          type="button"
          className={controlClass}
          aria-label={label}
          disabled
        >
          {logo}
        </button>
      )}
    </div>
  );
}
