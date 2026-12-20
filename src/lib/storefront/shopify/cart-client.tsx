"use client";

import { createCartComponents } from "@shopify/hydrogen/react";
import {
  createContext,
  type ReactNode,
  type SubmitEvent,
  useContext,
  useRef,
  useState,
} from "react";
import { useMarket } from "@/components/market/market-provider";
import { CART_GIFT_CARDS_PATH } from "../cart-paths";
import type { CART_HANDLERS } from "./cart";

const CART = createCartComponents<typeof CART_HANDLERS>();
const SEED_FAILED = createContext(false);
const GIFT_CARD_UPDATES = createContext<{
  pending: boolean;
  update: (
    operation:
      | { intent: "add"; code: string }
      | { intent: "remove"; id: string },
  ) => Promise<boolean>;
} | null>(null);

export const { useCart, useCartActions, useOptionalCart } = CART;

export function CartProvider({
  initialData,
  children,
}: {
  initialData: Parameters<typeof CART.CartProvider>[0]["initialData"];
  children: ReactNode;
}) {
  return (
    <SEED_FAILED.Provider value={initialData === undefined}>
      <CART.CartProvider initialData={initialData ?? { cart: null }}>
        <GiftCardUpdates>{children}</GiftCardUpdates>
      </CART.CartProvider>
    </SEED_FAILED.Provider>
  );
}

function GiftCardUpdates({ children }: { children: ReactNode }) {
  let { refresh } = useCartActions();
  let running = useRef(false);
  let [pending, setPending] = useState(false);
  let revalidating = useCart((state) => state.revalidating === true);

  return (
    <GIFT_CARD_UPDATES.Provider
      value={{
        pending: pending || revalidating,
        async update(operation) {
          if (running.current || revalidating) return false;
          running.current = true;
          setPending(true);
          try {
            let response = await fetch(CART_GIFT_CARDS_PATH, {
              method: "POST",
              credentials: "same-origin",
              mode: "same-origin",
              redirect: "error",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(operation),
            });
            if (!response.ok || (await response.json())?.ok !== true)
              return false;
            refresh();
            return true;
          } catch {
            return false;
          } finally {
            running.current = false;
            setPending(false);
          }
        },
      }}
    >
      {children}
    </GIFT_CARD_UPDATES.Provider>
  );
}

export function useGiftCardUpdates() {
  let updates = useContext(GIFT_CARD_UPDATES);
  if (!updates) throw new Error("Gift card updates require CartProvider.");
  return updates;
}

export function useCartForm() {
  let { formProps, register } = CART.useCartForm();
  return {
    register,
    formProps(options?: Parameters<typeof formProps>[0]) {
      let props = formProps(options);
      return {
        ...props,
        onSubmit(event: SubmitEvent<HTMLFormElement>) {
          if (window.Shopify?.actions?.updateCart) props.onSubmit?.(event);
        },
      };
    },
  };
}

export function useCartUnavailable() {
  let seedFailed = useContext(SEED_FAILED);
  let hasCart = useCart((state) => Boolean(state.data.id));
  return seedFailed && !hasCart;
}

export function useCartUpdatesPending() {
  let { pending } = useGiftCardUpdates();
  return useCart(
    (state) =>
      pending ||
      state.pending.cost === true ||
      state.pending.note ||
      state.revalidating === true,
  );
}

export function useCartMarketMismatch() {
  let market = useMarket()?.applied;
  return useCart(({ data }) =>
    Boolean(
      market &&
        data.id &&
        data.totalQuantity &&
        ((data.buyerIdentity?.countryCode &&
          data.buyerIdentity.countryCode !== market.country) ||
          data.cost?.totalAmount.currencyCode !== market.currency),
    ),
  );
}
