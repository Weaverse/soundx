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
  type MarketSnapshot,
  selectedMarketParams,
} from "@/lib/storefront/market-selection";

const MARKET = createContext<MarketSnapshot | null>(null);
const MARKET_CHANGE = createContext({
  pending: false,
  setPending: (_pending: boolean) => {},
});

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
        {children}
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
