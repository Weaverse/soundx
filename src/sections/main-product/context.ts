"use client";

import { useWeaverse } from "@weaverse/hydrogen/next";
import { createContext } from "react";
import type { ProductDetail } from "@/lib/storefront/shopify/product-detail";

export function useProductDetail() {
  return useWeaverse()?.dataContext?.product as ProductDetail | undefined;
}

export const PRODUCT_NAVIGATION = createContext<{
  pending: boolean;
  navigate: (href: string) => void;
} | null>(null);
