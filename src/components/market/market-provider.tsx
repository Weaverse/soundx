"use client";

import { useSearchParams } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  type AppliedMarket,
  type MarketCartAdjustment,
  type MarketSnapshot,
  selectedMarketParams,
} from "@/lib/storefront/market-selection";

const MARKET = createContext<MarketSnapshot | null>(null);
const MARKET_CHANGE = createContext({
  pending: false,
  setPending: (_pending: boolean) => {},
});
const CART_ADJUSTMENT_KEY = "soundx.market-cart-adjustments";
const CART_ADJUSTMENTS = createContext<readonly MarketCartAdjustment[]>([]);

export function carryMarketCartAdjustments(
  query: string,
  adjustments: MarketCartAdjustment[],
) {
  try {
    if (adjustments.length) {
      sessionStorage.setItem(
        CART_ADJUSTMENT_KEY,
        JSON.stringify({ query, adjustments }),
      );
    } else {
      sessionStorage.removeItem(CART_ADJUSTMENT_KEY);
    }
  } catch {
    // The market and cart are already committed even if storage is unavailable.
  }
}

export function useMarketCartAdjustments() {
  return useContext(CART_ADJUSTMENTS);
}

export function MarketProvider({
  initial,
  initialQuery,
  children,
}: {
  initial: MarketSnapshot | null;
  initialQuery: string;
  children: ReactNode;
}) {
  let [pending, setPending] = useState(false);
  let searchParams = useSearchParams();
  let query = searchParams ? selectedMarketParams(searchParams).toString() : "";
  let [receipt, setReceipt] = useState<{
    query: string;
    applied: AppliedMarket | null;
  }>({ query: initialQuery, applied: initial?.applied ?? null });
  let [cartReceipt, setCartReceipt] = useState<{
    query: string;
    adjustments: MarketCartAdjustment[];
  }>();

  useEffect(() => {
    try {
      let value = sessionStorage.getItem(CART_ADJUSTMENT_KEY);
      if (!value) return;
      sessionStorage.removeItem(CART_ADJUSTMENT_KEY);
      let incoming = JSON.parse(value);
      if (
        incoming.query === initialQuery &&
        Array.isArray(incoming.adjustments)
      )
        setCartReceipt(incoming);
    } catch {
      // Only the affected-item notice uses browser storage.
    }
  }, [initialQuery]);

  useEffect(() => {
    if (!initial || query === initialQuery) return;
    let controller = new AbortController();
    fetch(`/api/locale?${query}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return;
        let applied: AppliedMarket = await response.json();
        if (!controller.signal.aborted) setReceipt({ query, applied });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [initial, initialQuery, query]);

  let applied =
    query === initialQuery
      ? initial?.applied
      : receipt.query === query
        ? receipt.applied
        : null;
  return (
    <MARKET.Provider
      value={initial && applied ? { ...initial, applied } : null}
    >
      <MARKET_CHANGE.Provider value={{ pending, setPending }}>
        <CART_ADJUSTMENTS.Provider
          value={cartReceipt?.query === query ? cartReceipt.adjustments : []}
        >
          {children}
        </CART_ADJUSTMENTS.Provider>
      </MARKET_CHANGE.Provider>
    </MARKET.Provider>
  );
}

export function useMarket() {
  return useContext(MARKET);
}

export function useMarketParams() {
  let params = useSearchParams();
  let market = useMarket();
  let selection = params ? selectedMarketParams(params) : new URLSearchParams();
  if (selection.size && market) {
    selection.set("country", market.applied.country);
    selection.set("language", market.applied.language);
  }
  return selection;
}

export function useMarketChange() {
  return useContext(MARKET_CHANGE);
}
