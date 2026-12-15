import type { MoneyV2 } from "@shopify/hydrogen";
import type { CartThemeSettings } from "@/lib/weaverse/settings/cart";
import { CART_FREE_SHIPPING_DEFAULT } from "@/lib/weaverse/settings/cart";

function toCents(amount: number | string) {
  let decimal = String(amount);
  if (!/^\d+(?:\.\d{1,2}0*)?$/.test(decimal)) return null;
  let [whole, fraction = ""] = decimal.split(".");
  let cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0").slice(0, 2));
  return Number.isSafeInteger(cents) ? cents : null;
}

export function freeShippingProgress(
  settings: CartThemeSettings,
  subtotal: MoneyV2 | undefined,
) {
  if (
    settings.cartShowFreeShipping === false ||
    subtotal?.currencyCode !== "USD"
  )
    return null;
  let amount =
    settings.cartFreeShippingThreshold === undefined
      ? CART_FREE_SHIPPING_DEFAULT
      : settings.cartFreeShippingThreshold;
  let threshold = typeof amount === "number" ? toCents(amount) : null;
  let cents = toCents(subtotal.amount);
  if (!threshold || cents === null) return null;
  return {
    remaining: Math.max(0, threshold - cents),
    percent: Math.min(100, (cents / threshold) * 100),
  };
}

export function findDiscountCode<T extends { code: string }>(
  codes: readonly T[],
  code: string,
) {
  return codes.find((entry) => entry.code.toLowerCase() === code.toLowerCase());
}

export function confirmedDiscount(
  codes: readonly { code: string; applicable: boolean }[],
  code: string,
  pending: boolean,
  failed: boolean,
) {
  return (
    !pending && !failed && findDiscountCode(codes, code)?.applicable === true
  );
}

export function normalizeCartNote(note: string | null | undefined) {
  return (note ?? "").replace(/\r\n?/g, "\n");
}

export function confirmedNote(
  note: string | null | undefined,
  submitted: string,
  failed: boolean,
) {
  return !failed && note !== undefined && normalizeCartNote(note) === submitted;
}
