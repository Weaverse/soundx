import { connection } from "next/server";
import { Suspense } from "react";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { resourceNotFound } from "@/lib/storefront/shopify/not-found";
import { getProductHref } from "@/lib/storefront/shopify/product-card";
import { readProductDetail } from "@/lib/storefront/shopify/products";
import { readSimilarProducts } from "@/lib/storefront/shopify/similar-products";
import { WeaversePage } from "@/lib/weaverse/page";
import { loadProductDemoData } from "@/lib/weaverse/product-demo-data";
import { type SearchParams, toSearchParams } from "@/lib/weaverse/request-info";
import { hasVisibleSection } from "@/lib/weaverse/section-visibility";
import {
  loadNavigationDirectory,
  loadWeaversePage,
  weaverseProjectId,
} from "@/lib/weaverse/server";
import {
  SIMILAR_PRODUCTS_DEFAULTS,
  SIMILAR_PRODUCTS_SCHEMA,
} from "@/sections/main-product/schema";
import { TOP_COLLECTION_TYPE } from "@/sections/top-collection/schema";

type ProductPageProps = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<SearchParams>;
};

async function ProductContent({ params, searchParams }: ProductPageProps) {
  await connection();
  let [{ handle }, query] = await Promise.all([params, searchParams]);
  let [product, data] = await Promise.all([
    readProductDetail(handle, toSearchParams(query)),
    loadWeaversePage({
      type: "PRODUCT",
      handle,
      pathname: getProductHref(handle),
      searchParams: query,
    }),
  ]);
  if (!product) return resourceNotFound();
  if (!data) return null;

  let designMode = data.configs?.isDesignMode === true;
  // Supply up to the schema maximum so Studio can adjust the block in place.
  let [demoData, similarProducts, directory] = await Promise.allSettled([
    loadProductDemoData(handle, data),
    designMode ||
    hasVisibleSection(data.page, SIMILAR_PRODUCTS_SCHEMA.type, {
      respectEmptyChildren: true,
    })
      ? readSimilarProducts(handle, SIMILAR_PRODUCTS_DEFAULTS.maximumProducts)
      : null,
    loadNavigationDirectory(data, TOP_COLLECTION_TYPE),
  ]);

  return (
    <WeaversePage
      data={data}
      projectId={weaverseProjectId() ?? ""}
      directory={directory.status === "fulfilled" ? directory.value : undefined}
      dataContext={{
        product,
        ...(demoData.status === "fulfilled" ? demoData.value : {}),
        similarProducts:
          similarProducts.status === "fulfilled"
            ? (similarProducts.value ?? undefined)
            : undefined,
      }}
    />
  );
}

export default function ProductPage(props: ProductPageProps) {
  return (
    <main>
      <Suspense
        fallback={<p role="status">{STATIC_CONTENT.mainProduct.loading}</p>}
      >
        <ProductContent {...props} />
      </Suspense>
    </main>
  );
}
