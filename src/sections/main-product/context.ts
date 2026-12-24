"use client";

import { useItemInstance, useWeaverse } from "@weaverse/hydrogen/next";
import { createContext } from "react";
import type { ProductDemo } from "@/lib/storefront/product-demo";
import type { SpecificationGroup } from "@/lib/storefront/shopify/featured-product";
import type { ProductDetail } from "@/lib/storefront/shopify/product-detail";
import type { SimilarProduct } from "@/lib/storefront/shopify/similar-products";

export type ProductDataContext = {
  product: ProductDetail;
  specifications?: SpecificationGroup[];
  specificationsIntro?: string;
  similarProducts?: SimilarProduct[];
  demo?: ProductDemo;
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

export const PRODUCT_PURCHASE = createContext<{
  quantity: string;
  setQuantity: (quantity: string) => void;
  isAvailable: boolean;
  maxQuantity?: number;
  pending: boolean;
  setPending: (pending: boolean) => void;
} | null>(null);
