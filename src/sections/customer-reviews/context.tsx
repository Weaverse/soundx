"use client";

import { createContext, type ReactNode, useContext } from "react";
import type { ProductReviewsContext } from "@/lib/storefront/reviews/product-reviews-types";

const PRODUCT_REVIEWS = createContext<ProductReviewsContext | undefined>(
  undefined,
);

export function ProductReviewsProvider({
  value,
  children,
}: {
  value: ProductReviewsContext | undefined;
  children?: ReactNode;
}) {
  return (
    <PRODUCT_REVIEWS.Provider value={value}>
      {children}
    </PRODUCT_REVIEWS.Provider>
  );
}

export function useProductReviews() {
  return useContext(PRODUCT_REVIEWS);
}
