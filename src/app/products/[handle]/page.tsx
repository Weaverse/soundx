import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { readFeaturedProductSpecifications } from "@/lib/storefront/shopify/featured-product";
import { getProductHref } from "@/lib/storefront/shopify/product-card";
import { readProductDetail } from "@/lib/storefront/shopify/products";
import { WeaversePage } from "@/lib/weaverse/page";
import { type SearchParams, toSearchParams } from "@/lib/weaverse/request-info";
import { hasVisibleSection } from "@/lib/weaverse/section-visibility";
import { loadWeaversePage, weaverseProjectId } from "@/lib/weaverse/server";
import { SPECIFICATIONS_SCHEMA } from "@/sections/main-product/schema";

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
  if (!product) notFound();
  if (!data) return null;

  let designMode = data.configs?.isDesignMode === true;
  // Allow Studio to add Specifications on the current canvas.
  let specifications =
    designMode ||
    hasVisibleSection(data.page, SPECIFICATIONS_SCHEMA.type, {
      respectEmptyChildren: true,
    })
      ? await readFeaturedProductSpecifications(handle, {
          includeIntro: true,
        }).catch(() => null)
      : null;

  return (
    <WeaversePage
      data={data}
      projectId={weaverseProjectId() ?? ""}
      dataContext={{
        product,
        specifications: specifications?.specifications,
        specificationsIntro: specifications?.specificationsIntro,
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
