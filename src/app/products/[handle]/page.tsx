import type { ShopifyLocale } from "@shopify/hydrogen";
import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import type { Metadata } from "next";
import { connection } from "next/server";
import { cache } from "react";
import { NO_INDEX, storefrontMetadata } from "@/lib/storefront/seo";
import { readStorefrontLocale } from "@/lib/storefront/shopify/localization";
import { resourceNotFound } from "@/lib/storefront/shopify/not-found";
import { getProductHref } from "@/lib/storefront/shopify/product-card";
import type { ProductDetail } from "@/lib/storefront/shopify/product-detail";
import { readProductDetail } from "@/lib/storefront/shopify/products";
import { readSimilarProducts } from "@/lib/storefront/shopify/similar-products";
import { WeaversePage } from "@/lib/weaverse/page";
import { loadProductDemoData } from "@/lib/weaverse/product-demo-data";
import { loadProductReviewsData } from "@/lib/weaverse/product-reviews-data";
import { type SearchParams, toSearchParams } from "@/lib/weaverse/request-info";
import { hasVisibleSection } from "@/lib/weaverse/section-visibility";
import {
  loadNavigationDirectory,
  loadWeaversePage,
  weaverseProjectId,
} from "@/lib/weaverse/server";
import { ProductReviewsProvider } from "@/sections/customer-reviews/context";
import { ProductGalleryPreload } from "@/sections/main-product/gallery-image";
import {
  GALLERY_SCHEMA,
  SIMILAR_PRODUCTS_DEFAULTS,
  SIMILAR_PRODUCTS_SCHEMA,
} from "@/sections/main-product/schema";
import { TOP_COLLECTION_TYPE } from "@/sections/top-collection/schema";

type ProductPageProps = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<SearchParams>;
};

const LOAD_PRODUCT = cache(async (handle: string, search: string) => {
  let query: SearchParams = JSON.parse(search);
  let params = toSearchParams(query);
  let pathname = getProductHref(handle);
  let locale = await readStorefrontLocale(params);
  let [product, data] = await Promise.all([
    readProductDetail(handle, params, locale),
    loadWeaversePage({
      type: "PRODUCT",
      handle,
      pathname,
      searchParams: query,
      locale,
    }),
  ]);
  return { product, locale, data, pathname };
});

export async function generateMetadata({
  params,
  searchParams,
}: ProductPageProps): Promise<Metadata> {
  await connection();

  let [{ handle }, query] = await Promise.all([params, searchParams]);
  let result = await LOAD_PRODUCT(handle, JSON.stringify(query)).catch(
    () => null,
  );
  if (!result) return NO_INDEX;
  if (!result.product) return {}; // Next supplies noindex with the not-found response.
  if (!result.data?.page) return NO_INDEX;

  let { product, data, pathname } = result;
  return storefrontMetadata({
    pathname,
    title: product.seo?.title?.trim() || product.title,
    description:
      product.seo?.description?.trim() ||
      product.summary?.trim() ||
      product.description,
    image: product.images[0]?.url ?? product.featuredImage?.url,
    page: data,
    noIndex: data.isFallback === true || data.page.isFallback === true,
  });
}

async function ProductContent({ params, searchParams }: ProductPageProps) {
  await connection();
  let [{ handle }, query] = await Promise.all([params, searchParams]);
  let { product, locale, data } = await LOAD_PRODUCT(
    handle,
    JSON.stringify(query),
  );
  if (!product) return resourceNotFound();
  if (!data) return null;

  let leadImage = product.images[0];
  // Let the image download while the authored sections' data is still loading.
  return (
    <>
      {leadImage &&
        hasVisibleSection(data.page, GALLERY_SCHEMA.type, {
          respectEmptyChildren: true,
          respectDeleted: true,
        }) && <ProductGalleryPreload url={leadImage.url} />}
      <ProductComposition
        data={data}
        handle={handle}
        locale={locale}
        product={product}
        query={query}
      />
    </>
  );
}

async function ProductComposition({
  data,
  handle,
  locale,
  product,
  query,
}: {
  data: WeaverseNextLoaderData;
  handle: string;
  locale: ShopifyLocale | undefined;
  product: ProductDetail & { id: string };
  query: SearchParams;
}) {
  let variant = product.selected;
  let productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: product.images.map(({ url }) => url),
    offers: variant
      ? {
          "@type": "Offer",
          price: variant.price.amount,
          priceCurrency: variant.price.currencyCode,
          availability: !variant.availableForSale
            ? "https://schema.org/OutOfStock"
            : variant.currentlyNotInStock
              ? "https://schema.org/BackOrder"
              : "https://schema.org/InStock",
        }
      : undefined,
  };
  let designMode = data.configs?.isDesignMode === true;
  // Supply up to the schema maximum so Studio can adjust the block in place.
  let [demoData, similarProducts, directory, productReviews] =
    await Promise.allSettled([
      loadProductDemoData(handle, data, locale),
      designMode ||
      hasVisibleSection(data.page, SIMILAR_PRODUCTS_SCHEMA.type, {
        respectEmptyChildren: true,
      })
        ? readSimilarProducts(
            handle,
            SIMILAR_PRODUCTS_DEFAULTS.maximumProducts,
            locale,
          )
        : null,
      loadNavigationDirectory(data, TOP_COLLECTION_TYPE),
      loadProductReviewsData(
        { id: product.id, handle },
        data,
        toSearchParams(query),
      ),
    ]);

  return (
    <main
      data-product-path={`/products/${encodeURIComponent(handle)}`}
      tabIndex={-1}
    >
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: The serialized JSON escapes HTML tag openings.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replaceAll("<", "\\u003c"),
        }}
      />
      <ProductReviewsProvider
        value={
          productReviews.status === "fulfilled"
            ? productReviews.value
            : {
                handle,
                preview: false,
                canSubmit: false,
                result: { status: "unavailable" },
              }
        }
      >
        <WeaversePage
          data={data}
          projectId={weaverseProjectId() ?? ""}
          directory={
            directory.status === "fulfilled" ? directory.value : undefined
          }
          dataContext={{
            product,
            ...(demoData.status === "fulfilled" ? demoData.value : {}),
            similarProducts:
              similarProducts.status === "fulfilled"
                ? (similarProducts.value ?? undefined)
                : undefined,
          }}
        />
      </ProductReviewsProvider>
    </main>
  );
}

export default function ProductPage(props: ProductPageProps) {
  return <ProductContent {...props} />;
}
