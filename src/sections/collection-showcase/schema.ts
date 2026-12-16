import { createSchema } from "@weaverse/hydrogen/next";
import {
  collectionShowcaseBannerSettings,
  collectionShowcaseSettings,
} from "@/sections/product-slider/schema";

export const COLLECTION_SHOWCASE_TYPES = {
  root: "collection-showcase",
  banner: "collection-showcase--banner",
};

export const collectionShowcaseSchema = createSchema({
  type: COLLECTION_SHOWCASE_TYPES.root,
  title: "Collection Showcase",
  enabled: ({ page, group }) =>
    group === "body" &&
    (page.type === "PRODUCT" ||
      (page.type === "CUSTOM" && page.handle === "cart")),
  childTypes: [COLLECTION_SHOWCASE_TYPES.banner],
  settings: collectionShowcaseSettings(),
  presets: { children: [{ type: COLLECTION_SHOWCASE_TYPES.banner }] },
});

export const collectionShowcaseBannerSchema = createSchema({
  type: COLLECTION_SHOWCASE_TYPES.banner,
  title: "Banner",
  limit: 1,
  settings: collectionShowcaseBannerSettings(),
});
