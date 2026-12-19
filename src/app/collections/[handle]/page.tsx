import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense } from "react";

import { prepareCollectionFilters } from "@/lib/storefront/collection-filters";
import { NO_INDEX, storefrontMetadata } from "@/lib/storefront/seo";
import { readListingCount } from "@/lib/storefront/shopify/listing-count";
import {
  listingHref,
  listingSlice,
  listingSortOptions,
  readMainCollection,
} from "@/lib/storefront/shopify/main-collection";
import { resourceNotFound } from "@/lib/storefront/shopify/not-found";
import { WeaversePage } from "@/lib/weaverse/page";
import { type SearchParams, toSearchParams } from "@/lib/weaverse/request-info";
import { hasVisibleSection } from "@/lib/weaverse/section-visibility";
import {
  loadNavigationDirectory,
  loadWeaversePage,
  weaverseProjectId,
} from "@/lib/weaverse/server";
import type { CollectionHeroData } from "@/sections/collection-hero/data-context";
import type { MainCollectionData } from "@/sections/main-collection/data-context";
import {
  MAIN_COLLECTION_TYPE,
  PRODUCT_GRID_TYPE,
  TOOLBAR_TYPE,
} from "@/sections/main-collection/schema";

const MAIN_COLLECTION_PREVIEW_TYPES = new Set([
  MAIN_COLLECTION_TYPE,
  PRODUCT_GRID_TYPE,
  TOOLBAR_TYPE,
]);

type CollectionPageProps = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<SearchParams>;
};

const LOAD_COLLECTION = cache(async (handle: string, search: string) => {
  let query: SearchParams = JSON.parse(search);
  let pathname = `/collections/${encodeURIComponent(handle)}`;
  let urlParams = toSearchParams(query);
  let projectId = weaverseProjectId();
  let [listing, data] = await Promise.all([
    readMainCollection(handle, urlParams),
    loadWeaversePage({
      type: "COLLECTION",
      pathname,
      handle,
      searchParams: query,
    }),
  ]);
  return { listing, data, projectId, pathname, urlParams };
});

export async function generateMetadata({
  params,
  searchParams,
}: CollectionPageProps): Promise<Metadata> {
  let { handle } = await params;
  await connection();
  let query = await searchParams;
  let result = await LOAD_COLLECTION(handle, JSON.stringify(query)).catch(
    () => null,
  );
  if (!result?.projectId || !result.data?.page) return NO_INDEX;

  let { listing, data, pathname } = result;
  let { collection } = listing;
  if (!collection) return NO_INDEX;

  return storefrontMetadata({
    pathname,
    title: collection.seo?.title?.trim() || collection.title,
    description: collection.seo?.description?.trim() || collection.description,
    image: collection.image?.url,
    page: data,
    noIndex: data.isFallback === true || data.page.isFallback === true,
  });
}

async function CollectionContent({
  params,
  searchParams,
}: CollectionPageProps) {
  let { handle } = await params;
  await connection();
  let query = await searchParams;
  let { listing, data, projectId, pathname, urlParams } = await LOAD_COLLECTION(
    handle,
    JSON.stringify(query),
  );
  let {
    keys,
    selected,
    collection,
    filters: effectiveFilters,
    locale,
  } = listing;

  if (!projectId || !data?.page) {
    notFound();
  }

  let configs = data.configs;
  let isMainCollectionPreview =
    configs?.isPreviewMode === true &&
    typeof configs.sectionType === "string" &&
    MAIN_COLLECTION_PREVIEW_TYPES.has(configs.sectionType);
  if (collection === null && !isMainCollectionPreview) {
    return resourceNotFound();
  }

  let heroData: CollectionHeroData | undefined;
  let mainCollection: MainCollectionData | undefined;
  if (collection) {
    let {
      products,
      hasNextPage,
      endCursor,
      filters,
      currencyCode,
      priceFacets,
      handle: collectionHandle,
      title,
      description,
      image,
      technicalKeys,
    } = collection;
    heroData = { handle: collectionHandle, title, description, image };
    let hasMainCollection = hasVisibleSection(data.page, MAIN_COLLECTION_TYPE, {
      respectEmptyChildren: true,
    });
    mainCollection = {
      status: "ready",
      ...listingSlice(
        pathname,
        urlParams,
        products,
        { hasNextPage, endCursor },
        locale,
      ),
      sourceHref: listingHref(pathname, urlParams),
      sortOptions: listingSortOptions(pathname, urlParams),
      totalCount: hasMainCollection
        ? readListingCount(handle, effectiveFilters, locale)
        : undefined,
      filters: prepareCollectionFilters(
        pathname,
        urlParams,
        selected,
        filters,
        currencyCode,
        priceFacets,
        keys ?? technicalKeys,
      ),
    };
  } else if (collection === undefined) {
    mainCollection = {
      status: "error",
      filters: prepareCollectionFilters(pathname, urlParams, selected, []),
    };
  }

  let isDesignMode = configs?.isDesignMode === true;
  let directory = loadNavigationDirectory(data);
  // Keep Studio's canvas complete; on the storefront only the rail waits.
  let streamDirectory = !isDesignMode && configs?.isPreviewMode !== true;

  return (
    <div data-collection-design={isDesignMode ? "" : undefined}>
      <WeaversePage
        data={data}
        projectId={projectId}
        collection={heroData}
        directory={streamDirectory ? undefined : await directory}
        navigationDirectory={streamDirectory ? directory : undefined}
        mainCollection={mainCollection}
      />
    </div>
  );
}

export default function CollectionPage(props: CollectionPageProps) {
  return (
    <Suspense
      fallback={<p className="collection-loading">Loading collection…</p>}
    >
      <CollectionContent {...props} />
    </Suspense>
  );
}
