import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense } from "react";

import { NO_INDEX, storefrontMetadata } from "@/lib/storefront/seo";
import {
  catalogFilterLinks,
  listingHref,
  listingSortOptions,
  readMainCatalog,
} from "@/lib/storefront/shopify/main-collection";
import { WeaversePage } from "@/lib/weaverse/page";
import { type SearchParams, toSearchParams } from "@/lib/weaverse/request-info";
import { hasVisibleSection } from "@/lib/weaverse/section-visibility";
import {
  loadNavigationDirectory,
  loadWeaversePage,
  weaverseProjectId,
} from "@/lib/weaverse/server";
import { COLLECTION_HERO_DEFAULTS } from "@/sections/collection-hero/schema";
import type { MainCollectionData } from "@/sections/main-collection/data-context";
import {
  MAIN_COLLECTION_TYPE,
  PRODUCT_GRID_TYPE,
  TOOLBAR_TYPE,
} from "@/sections/main-collection/schema";

import { ProductsLoading } from "./products-loading";

const PATHNAME = "/products";

type AllProductsPageProps = {
  searchParams: Promise<SearchParams>;
};

const LOAD_PRODUCTS = cache(async (search: string) => {
  let query: SearchParams = JSON.parse(search);
  let urlParams = toSearchParams(query);
  let projectId = weaverseProjectId();
  let data = await loadWeaversePage({
    type: "ALL_PRODUCTS",
    pathname: PATHNAME,
    searchParams: query,
  });

  if (!projectId || !data?.page) return null;

  let hasMainCollection = hasVisibleSection(data.page, MAIN_COLLECTION_TYPE, {
    respectEmptyChildren: true,
  });
  let configs = data.configs;
  let isMainCollectionPreview =
    configs?.isPreviewMode === true &&
    (configs.sectionType === MAIN_COLLECTION_TYPE ||
      configs.sectionType === TOOLBAR_TYPE ||
      configs.sectionType === PRODUCT_GRID_TYPE);
  let catalog = readMainCatalog(urlParams, {
    includeMetadata: hasMainCollection || isMainCollectionPreview,
  }).catch(() => undefined);
  return { data, projectId, urlParams, catalog };
});

async function resolveProducts({ searchParams }: AllProductsPageProps) {
  await connection();
  return LOAD_PRODUCTS(JSON.stringify(await searchParams));
}

export async function generateMetadata(
  props: AllProductsPageProps,
): Promise<Metadata> {
  let result = await resolveProducts(props);
  if (!result) return NO_INDEX;

  let { data, catalog } = result;
  return storefrontMetadata({
    pathname: PATHNAME,
    title: COLLECTION_HERO_DEFAULTS.catalogHeading,
    page: data,
    noIndex:
      !(await catalog) ||
      data.isFallback === true ||
      data.page.isFallback === true,
  });
}

async function AllProductsContent(props: AllProductsPageProps) {
  let result = await resolveProducts(props);
  if (!result) notFound();

  let { data, projectId, urlParams } = result;
  let [catalog, directory] = await Promise.all([
    result.catalog,
    loadNavigationDirectory(data),
  ]);
  let mainCollection: MainCollectionData = catalog
    ? {
        scope: "catalog",
        status: "ready",
        ...catalog,
        sourceHref: listingHref(PATHNAME, urlParams),
        sortOptions: listingSortOptions(PATHNAME, urlParams),
      }
    : {
        scope: "catalog",
        status: "error",
        filters: catalogFilterLinks(urlParams),
      };

  return (
    <WeaversePage
      data={data}
      projectId={projectId}
      directory={directory}
      mainCollection={mainCollection}
    />
  );
}

export default function AllProductsPage(props: AllProductsPageProps) {
  return (
    <Suspense fallback={<ProductsLoading />}>
      <AllProductsContent {...props} />
    </Suspense>
  );
}
