import "server-only";

import type { ShopifyLocale } from "@shopify/hydrogen";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { readFeaturedProductSpecifications } from "@/lib/storefront/shopify/featured-product";
import { readProductDemo } from "@/lib/storefront/shopify/product-demo";
import type { ProductDataContext } from "@/sections/main-product/context";
import {
  MAIN_PRODUCT_SCHEMA,
  SPECIFICATIONS_SCHEMA,
} from "@/sections/main-product/schema";
import {
  DEMO_SPEC_ITEM_SCHEMA,
  DEMO_SPECS_STRIP_SCHEMA,
  PRODUCT_DEMO_SCHEMA,
} from "@/sections/product-demo/schema";
import { hasVisibleSection } from "./section-visibility";

export async function loadProductDemoData(
  handle: string,
  { configs, page }: WeaverseNextLoaderData,
  locale?: ShopifyLocale,
): Promise<
  Pick<ProductDataContext, "demo" | "specifications" | "specificationsIntro">
> {
  let designMode = configs?.isDesignMode === true;
  let previewType =
    configs?.isPreviewMode === true ? configs.sectionType : undefined;
  let visible = (type: string) =>
    hasVisibleSection(page, type, {
      respectEmptyChildren: true,
      respectDeleted: true,
    });
  let demoPreview = designMode || previewType === PRODUCT_DEMO_SCHEMA.type;
  let showSpecifications =
    designMode ||
    previewType === MAIN_PRODUCT_SCHEMA.type ||
    visible(SPECIFICATIONS_SCHEMA.type);
  let showStrip =
    demoPreview ||
    (visible(DEMO_SPECS_STRIP_SCHEMA.type) &&
      visible(DEMO_SPEC_ITEM_SCHEMA.type));

  let [specificationsResult, demoResult] = await Promise.allSettled([
    showSpecifications || showStrip
      ? readFeaturedProductSpecifications(handle, {
          includeIntro: showSpecifications,
          locale,
        })
      : null,
    demoPreview || visible(PRODUCT_DEMO_SCHEMA.type)
      ? readProductDemo(handle)
      : undefined,
  ]);
  let specs =
    specificationsResult.status === "fulfilled"
      ? specificationsResult.value
      : null;
  return {
    specifications: specs?.specifications,
    specificationsIntro: specs?.specificationsIntro,
    demo: demoResult.status === "fulfilled" ? demoResult.value : undefined,
  };
}
