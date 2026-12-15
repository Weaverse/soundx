"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import Image from "next/image";
import type { ReactNode } from "react";
import { CartGiftCards } from "@/components/cart/cart-gift-cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CartThemeSettings } from "@/lib/weaverse/settings/cart";
import { CartCheckout } from "./cart-checkout";
import { CartDiscounts } from "./cart-discounts";
import { cartDiscountMoney, cartMoney } from "./cart-money";
import { CartNote, CartNoteDisclosure } from "./cart-note";
import type { MainCartData } from "./main-cart";

const PAYMENT_MARKS = [
  { brand: "Visa", file: "visa.svg", width: 38, height: 24 },
  { brand: "Mastercard", file: "mastercard.svg", width: 38, height: 24 },
  { brand: "Apple Pay", file: "apple-pay.svg", width: 29, height: 24 },
  { brand: "Amex", file: "amex.svg", width: 38, height: 24 },
  { brand: "PayPal", file: "paypal.svg", width: 38, height: 24 },
];

export function CartPaymentMarks({ className }: { className: string }) {
  let { t } = useTranslation();
  return (
    <ul
      aria-label={t("cart.paymentMarks")}
      className={className}
      data-cart-payment-marks
    >
      {PAYMENT_MARKS.map(({ brand, file, width, height }) => (
        <li key={brand}>
          <Image
            src={`/icons/payments/${file}`}
            alt={brand}
            width={width}
            height={height}
            unoptimized
            className="object-contain"
            style={{ width, height }}
          />
        </li>
      ))}
    </ul>
  );
}

function BreakdownRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 justify-between gap-3">
      <dt className="min-w-0 wrap-anywhere">{label}</dt>
      <dd className="max-w-[60%] shrink-0 wrap-break-word text-right">
        {children}
      </dd>
    </div>
  );
}

export type OrderSummaryData = Pick<
  MainCartData,
  "discountCodes" | "discountApplications"
> & {
  cost: Pick<MainCartData["cost"], "subtotalAmount" | "totalAmount">;
};

export function OrderSummary({
  confirmed,
  pricesPending,
  settings,
  sample = false,
}: {
  confirmed: OrderSummaryData;
  pricesPending: boolean;
  settings: CartThemeSettings;
  sample?: boolean;
}) {
  let { t } = useTranslation();
  let { cost, discountCodes, discountApplications } = confirmed;
  let applications = discountApplications ?? [];
  let codesByName = new Map(
    discountCodes.map((discount) => [discount.code.toLowerCase(), discount]),
  );
  let matchedCodes = new Set<string>();
  let discountRows = applications.map((application, index) => {
    let code =
      application.__typename === "CartCodeDiscountApplication"
        ? application.code
        : undefined;
    let matchingCode = code ? codesByName.get(code.toLowerCase()) : undefined;
    if (matchingCode) matchedCodes.add(matchingCode.code);
    return (
      <BreakdownRow
        // biome-ignore lint/suspicious/noArrayIndexKey: Shopify supplies no application ID and may repeat application types.
        key={index}
        label={
          code
            ? t("cart.namedDiscount", { code: matchingCode?.code ?? code })
            : t("cart.discount")
        }
      >
        {cartDiscountMoney(application.totalAllocatedAmount) ??
          t("cart.discountAmountUnavailable")}
      </BreakdownRow>
    );
  });
  let unmatchedCodes = discountCodes.filter(
    ({ code }) => !matchedCodes.has(code),
  );

  return (
    <section
      data-cart-summary
      data-cart-sample={sample || undefined}
      aria-labelledby="cart-summary-title"
      className="mx-auto grid w-full min-w-0 max-w-[400px] gap-6 rounded-md bg-background p-8 font-sans text-sm"
    >
      <header className="grid gap-1">
        <h2 id="cart-summary-title" className="text-xl/[30px] font-medium">
          {t("cart.summary")}
        </h2>
        <p className="text-text-muted">{t("cart.summaryHint")}</p>
        {sample && <p className="text-text-muted">{t("cart.previewSample")}</p>}
      </header>
      {settings.cartEnableDiscountCode !== false && (
        <div className="border-t border-border-subtle pt-6">
          {sample ? (
            <div
              data-cart-discounts
              className="flex items-stretch gap-3 max-[319px]:flex-col"
            >
              <Input
                disabled
                aria-label={t("cart.discountCode")}
                placeholder={t("cart.discountCode")}
                variant="with-arrow"
                className="min-h-[49px] flex-1 py-3"
                inputClassName="text-text-main placeholder:text-text-muted"
              />
              <Button type="button" disabled size="sm" variant="outlined">
                {t("cart.applyDiscount")}
              </Button>
            </div>
          ) : (
            <CartDiscounts />
          )}
        </div>
      )}
      {!sample && settings.cartEnableGiftCard === true && <CartGiftCards />}
      <div
        data-cart-breakdown
        className="grid gap-4 border-t border-border-subtle pt-6"
      >
        <h3 className="font-medium">{t("cart.breakdown")}</h3>
        <dl
          data-cart-prices
          className="grid gap-3 aria-busy:opacity-50"
          aria-busy={pricesPending}
        >
          <BreakdownRow label={t("cart.subtotal")}>
            {cartMoney(cost?.subtotalAmount) ?? t("cart.noDiscount")}
          </BreakdownRow>
          <BreakdownRow label={t("cart.shipping")}>
            <span className="text-text-muted">
              {t("cart.calculatedAtCheckout")}
            </span>
          </BreakdownRow>
          {discountRows}
          {unmatchedCodes.map(({ code, applicable }) => (
            <BreakdownRow key={code} label={t("cart.namedDiscount", { code })}>
              <span className="text-text-muted">
                {t(
                  applicable
                    ? "cart.discountApplied"
                    : "cart.discountNotApplicable",
                )}
              </span>
            </BreakdownRow>
          ))}
          {!discountRows.length && !unmatchedCodes.length && (
            <BreakdownRow label={t("cart.discount")}>
              {t("cart.noDiscount")}
            </BreakdownRow>
          )}
          <BreakdownRow label={t("cart.tax")}>
            <span className="text-text-muted">
              {t("cart.calculatedAtCheckout")}
            </span>
          </BreakdownRow>
          <div className="mt-1 border-t border-border-subtle pt-4 text-xl/[30px] font-medium">
            <BreakdownRow label={t("cart.total")}>
              {cartMoney(cost?.totalAmount) ?? t("cart.noDiscount")}
            </BreakdownRow>
          </div>
        </dl>
      </div>
      <div className="grid gap-4 border-t border-border-subtle pt-6">
        {settings.cartEnableDeliveryNote !== false &&
          (sample ? (
            <CartNoteDisclosure>
              <div className="mt-3 grid justify-items-start gap-2">
                <Textarea
                  aria-label={t("cart.note")}
                  disabled
                  rows={3}
                  variant="order-note"
                  className="min-h-0 resize-y rounded-sm text-sm"
                />
                <Button type="button" disabled variant="outlined" size="sm">
                  {t("cart.saveNote")}
                </Button>
              </div>
            </CartNoteDisclosure>
          ) : (
            <CartNote />
          ))}
        {sample ? (
          <Button
            type="button"
            disabled
            fullWidth
            data-cart-checkout
            className="min-h-[49px] py-3"
          >
            {t("cart.checkout")}
          </Button>
        ) : (
          <CartCheckout />
        )}
        <p className="flex items-center justify-center gap-2 text-center text-text-muted">
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
          >
            <rect x="3" y="7" width="10" height="7" rx="1.5" />
            <path d="M5 7V5a3 3 0 116 0v2m-3 3v2" />
          </svg>
          {t("cart.secureCheckout")}
        </p>
        {settings.cartShowPaymentIcons !== false && (
          <CartPaymentMarks className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2" />
        )}
      </div>
    </section>
  );
}
