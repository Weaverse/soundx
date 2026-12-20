"use client";

import { preload } from "react-dom";
import { storefrontImageUrl } from "@/lib/storefront/image";

export function productGalleryImageUrl(url: string) {
  return storefrontImageUrl(url, 1320);
}

export function ProductGalleryPreload({ url }: { url: string }) {
  preload(productGalleryImageUrl(url), { as: "image", fetchPriority: "high" });
  return null;
}
