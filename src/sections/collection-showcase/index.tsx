"use client";

import { cn } from "@/lib/cn";
import {
  ProductSliderSection,
  type SliderProps,
} from "@/sections/product-slider";
import { COLLECTION_SHOWCASE_TYPES } from "./schema";

export default function CollectionShowcase({
  className,
  ...props
}: SliderProps) {
  return (
    <ProductSliderSection
      {...props}
      className={cn("soundx-collection-showcase", className)}
      showcaseBannerType={COLLECTION_SHOWCASE_TYPES.banner}
    />
  );
}
