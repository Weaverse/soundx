"use client";

import {
  type WeaverseNextRequestInfo,
  useWeaverse,
} from "@weaverse/hydrogen/next";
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
  let request = useWeaverse<{ requestInfo?: WeaverseNextRequestInfo }>()
    ?.requestInfo;
  let cart = request?.pageType === "CUSTOM" && request.pathname === "/cart";
  return (
    <ProductSliderSection
      {...props}
      className={cn(
        "soundx-collection-showcase",
        cart && "soundx-cart-showcase",
        className,
      )}
      showcaseBannerType={COLLECTION_SHOWCASE_TYPES.banner}
    />
  );
}
