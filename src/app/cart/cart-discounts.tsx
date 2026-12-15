"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import { type FormEvent, useId, useRef, useState } from "react";
import { findDiscountCode } from "@/components/cart/cart-drawer-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart, useCartForm } from "@/lib/storefront/shopify/cart-client";

function CartDiscount({
  code,
  applicable,
}: {
  code: string;
  applicable: boolean;
}) {
  let { t } = useTranslation();
  let { formProps, register } = useCartForm();
  let pending = useCart((state) => state.pending.discountCodes.has(code));
  let error = useCart((state) => state.errors.discountCodes.get(code));
  let message = error?.userErrors[0]?.message ?? error?.warnings[0]?.message;
  let messageId = useId();

  return (
    <li
      data-cart-discount-chip
      className="flex w-fit max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-sm bg-surface-subtle px-2.5 py-1 text-xs"
    >
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
      >
        <path d="M2.5 2.5h5l6 6-5 5-6-6z" strokeLinejoin="round" />
        <circle cx="5.25" cy="5.25" r=".65" />
      </svg>
      <span
        className="min-w-0 wrap-anywhere aria-busy:opacity-50"
        aria-busy={pending}
      >
        {code} ·{" "}
        {pending
          ? t("cart.updatingDiscount")
          : applicable
            ? t("cart.discountApplied")
            : t("cart.discountNotApplicable")}
      </span>
      <form {...formProps()} aria-busy={pending}>
        <input type="hidden" {...register("discountCode", { value: code })} />
        <Button
          {...register("discount-remove")}
          type="submit"
          size="sm"
          variant="outlined"
          className="rounded-sm px-2 py-0.5 text-xs inset-ring-0"
          aria-label={t("cart.removeDiscount", { code })}
          aria-describedby={message ? messageId : undefined}
        >
          {t("cart.remove")}
        </Button>
      </form>
      {message && (
        <p id={messageId} role="alert" className="w-full wrap-anywhere">
          {message}
        </p>
      )}
    </li>
  );
}

export function CartDiscounts() {
  let { t } = useTranslation();
  let { formProps, register } = useCartForm();
  let discounts = useCart((state) => state.data.discountCodes);
  let pending = useCart((state) => state.pending.discountCodes.size > 0);
  let [validation, setValidation] = useState("");
  let input = useRef<HTMLInputElement>(null);
  let inputId = useId();
  let feedbackId = useId();

  function validateCode(event: FormEvent<HTMLFormElement>) {
    let field = input.current;
    if (!field) {
      event.preventDefault();
      return;
    }

    let code = field.value.trim();
    let duplicate = findDiscountCode(discounts, code);
    if (!code || duplicate) {
      event.preventDefault();
      setValidation(
        code ? t("cart.discountDuplicate") : t("cart.discountRequired"),
      );
      return;
    }

    field.value = code;
    setValidation("");
  }

  return (
    <div data-cart-discounts className="space-y-4">
      <form
        {...formProps({
          beforeSubmit: validateCode,
          afterSubmit: (event) => event.currentTarget.reset(),
        })}
        aria-busy={pending}
      >
        <label htmlFor={inputId} className="sr-only">
          {t("cart.discountCode")}
        </label>
        <div className="flex items-stretch gap-3 max-[319px]:flex-col">
          <Input
            {...register("discountCode", { defaultValue: "" })}
            ref={input}
            id={inputId}
            placeholder={t("cart.discountCode")}
            variant="with-arrow"
            className="min-h-[49px] flex-1 py-3"
            inputClassName="text-text-main placeholder:text-text-muted"
            required
            pattern=".*\S.*"
            spellCheck={false}
            onChange={() => setValidation("")}
            aria-invalid={Boolean(validation) || undefined}
            aria-describedby={validation ? feedbackId : undefined}
          />
          <Button
            {...register("discount-apply")}
            type="submit"
            size="sm"
            variant="outlined"
          >
            {t("cart.applyDiscount")}
          </Button>
        </div>
        {validation && (
          <p id={feedbackId} role="alert">
            {validation}
          </p>
        )}
      </form>

      <CartDiscountCodes />
    </div>
  );
}

export function CartDiscountCodes() {
  let { t } = useTranslation();
  let discounts = useCart((state) => state.data.discountCodes);
  let pending = useCart((state) => state.pending.discountCodes.size > 0);
  let errors = useCart((state) => state.errors.discountCodes);
  let warnings = useCart((state) => state.errors.cart.warnings);
  let discountWarning = warnings.find((warning) =>
    warning.code?.startsWith("DISCOUNT_"),
  );

  return (
    <>
      {discounts.length > 0 && (
        <ul
          className="flex flex-wrap gap-2"
          aria-label={t("cart.discountCodes")}
        >
          {discounts.map(({ code, applicable }) => (
            <CartDiscount key={code} code={code} applicable={applicable} />
          ))}
        </ul>
      )}
      <p className="sr-only" role="status">
        {pending ? t("cart.updatingDiscount") : null}
      </p>
      {discountWarning && <p role="alert">{discountWarning.message}</p>}
      {[...errors].map(([code, error]) => {
        if (discounts.some((discount) => discount.code === code)) return null;

        let message =
          error.userErrors[0]?.message ?? error.warnings[0]?.message;
        return (
          message && (
            <p key={code} role="alert">
              {code} · {message}
            </p>
          )
        );
      })}
    </>
  );
}
