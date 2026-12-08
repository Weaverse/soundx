"use client";

import {
  configureCartEndpoint,
  createCartFormRegister,
  createCartStore,
} from "@shopify/hydrogen";
import Script from "next/script";
import { type FormEvent, type Ref, useContext, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { QuantityInput } from "@/components/ui/quantity-input";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { elementAttributes } from "@/sections/weaverse-element";
import { useProductLabels } from "./blocks";
import { PRODUCT_NAVIGATION, useProductDetail } from "./context";
import type { BlockProps } from "./index";

const CART_ENDPOINT = "/api/cart";
const REGISTER_CART_FIELD = createCartFormRegister();
const QUANTITY_LABELS = STATIC_CONTENT.featuredProduct;
let cartEndpointConfigured = false;
let submissionPending = false;

function cart() {
  if (!cartEndpointConfigured) {
    configureCartEndpoint(CART_ENDPOINT);
    cartEndpointConfigured = true;
  }
  return createCartStore({ initialData: { cart: null } });
}

function quantityInCart(store: ReturnType<typeof cart>, merchandiseId: string) {
  return store
    .getState()
    .data.lines.nodes.reduce(
      (quantity, line) =>
        line.merchandise?.id === merchandiseId
          ? quantity + line.quantity
          : quantity,
      0,
    );
}

export function ProductAddToBag({
  className,
  label,
  ref,
  ...rest
}: BlockProps & { label?: string }) {
  let product = useProductDetail();
  let variant = product?.selected;
  let copy = useProductLabels();
  let navigation = useContext(PRODUCT_NAVIGATION);
  let quantityInput = useRef<HTMLInputElement>(null);
  let quantityAnimation = useRef<Animation | null>(null);
  let [pending, setPending] = useState(false);
  let [feedback, setFeedback] = useState<{
    id: string;
    state: "added" | "addError";
  }>();
  let isAvailable =
    variant?.availableForSale &&
    !product?.requiresSellingPlan &&
    !variant.requiresComponents;
  let max = variant?.currentlyNotInStock
    ? undefined
    : (variant?.quantityAvailable ?? undefined);

  function onQuantityChange(quantity: number | undefined, direction?: -1 | 1) {
    let input = quantityInput.current;
    if (!input || quantity === undefined || direction === undefined) return;

    // A stepper button becomes disabled at the bound. Keep keyboard focus
    // inside the control instead of letting it fall back to the document.
    let active = document.activeElement;
    if (
      active instanceof HTMLButtonElement &&
      input.parentElement?.contains(active) &&
      (direction === -1 ? quantity <= 1 : max !== undefined && quantity >= max)
    ) {
      input.focus({ preventScroll: true });
    }

    quantityAnimation.current?.cancel();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    quantityAnimation.current = input.animate(
      [
        { transform: `translateY(${3 * direction}px)`, opacity: 0.65 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAvailable || !variant || navigation?.pending || submissionPending)
      return;
    let form = event.currentTarget;
    let quantity = Number(new FormData(form).get("quantity"));
    if (!Number.isSafeInteger(quantity) || quantity < 1) return;

    let id = variant.id;
    let store = cart();
    submissionPending = true;
    setPending(true);
    setFeedback(undefined);
    try {
      // Establish the cookie-owned cart baseline before the store projects
      // its optimistic line. Confirmation must include the requested increase.
      await store.fetch();
      let fields = new FormData(form);
      if (
        fields.get("merchandiseId") !== id ||
        Number(fields.get("quantity")) !== quantity
      ) {
        throw new Error("The product selection changed.");
      }
      let previousQuantity = quantityInCart(store, id);
      await store.handleFormSubmit(event.nativeEvent as SubmitEvent);
      let { errors, pending: remaining } = store.getState();
      let confirmed = quantityInCart(store, id);
      let hasErrors =
        remaining.lines.size > 0 ||
        errors.cart.userErrors.length > 0 ||
        errors.network.length > 0 ||
        Array.from(errors.lines.values()).some(
          ({ userErrors }) => userErrors.length > 0,
        );
      setFeedback({
        id,
        state:
          !hasErrors && confirmed >= previousQuantity + quantity
            ? "added"
            : "addError",
      });
    } catch {
      setFeedback({ id, state: "addError" });
    } finally {
      store.destroy();
      submissionPending = false;
      setPending(false);
    }
  }

  let visibleFeedback =
    feedback && feedback.id === variant?.id ? feedback.state : undefined;
  let buttonLabel = pending
    ? copy("adding")
    : isAvailable
      ? label?.trim() || copy("addToBag")
      : copy(variant && !variant.availableForSale ? "soldOut" : "unavailable");

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-buy", className)}
    >
      {product && (
        <>
          <Script
            id="shopify-standard-actions"
            src="https://cdn.shopify.com/storefront/standard-actions.js"
            type="module"
            crossOrigin="anonymous"
          />
          <form
            action={CART_ENDPOINT}
            method="post"
            onSubmit={submit}
            aria-busy={pending || undefined}
          >
            <input
              type="hidden"
              {...REGISTER_CART_FIELD("merchandiseId", {
                value: variant?.id ?? "",
              })}
            />
            <QuantityInput
              key={variant?.id}
              ref={quantityInput}
              onValueChange={onQuantityChange}
              className="soundx-mp-quantity"
              name="quantity"
              defaultValue={1}
              max={max && max > 0 ? max : undefined}
              readOnly={pending}
              disabled={!isAvailable || navigation?.pending}
              aria-label={QUANTITY_LABELS.quantity}
              required
              decrementLabel={QUANTITY_LABELS.decrease}
              incrementLabel={QUANTITY_LABELS.increase}
            />
            <Button
              {...REGISTER_CART_FIELD("add")}
              type="submit"
              className="soundx-mp-add-button"
              disabled={!isAvailable || pending || navigation?.pending}
            >
              {buttonLabel}
            </Button>
          </form>
          <p role="status" data-cart-feedback={visibleFeedback}>
            {visibleFeedback && copy(visibleFeedback)}
          </p>
        </>
      )}
    </div>
  );
}
