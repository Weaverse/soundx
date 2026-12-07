"use client";

import { useItemInstance, useWeaverse } from "@weaverse/hydrogen/next";
import { createContext } from "react";
import type { SpecificationGroup } from "@/lib/storefront/shopify/featured-product";
import type { ProductDetail } from "@/lib/storefront/shopify/product-detail";

export type ProductDataContext = {
  product: ProductDetail;
  specifications?: SpecificationGroup[];
  specificationsIntro?: string;
};

export function useProductData() {
  return useWeaverse()?.dataContext as ProductDataContext | undefined;
}

export function useProductDetail() {
  return useProductData()?.product;
}

export function useProductEditorPreview() {
  let runtime = useItemInstance()?.weaverse;
  return runtime?.isDesignMode || runtime?.isPreviewMode;
}

export const PRODUCT_NAVIGATION = createContext<{
  pending: boolean;
  navigate: (href: string) => void;
} | null>(null);
