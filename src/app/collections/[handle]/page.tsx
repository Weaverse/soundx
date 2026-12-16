import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { prepareCollectionFilters } from "@/lib/storefront/collection-filters";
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

async function CollectionContent({
  params,
  searchParams,
}: CollectionPageProps) {
  let { handle } = await params;
  await connection();

  let query = await searchParams;
  let pathname = `/collections/${encodeURIComponent(handle)}`;
  let urlParams = toSearchParams(query);
  let projectId = weaverseProjectId();
  let [{ keys, selected, collection, filters: effectiveFilters }, data] =
    await Promise.all([
      readMainCollection(handle, urlParams),
      loadWeaversePage({
        type: "COLLECTION",
        pathname,
        handle,
        searchParams: query,
      }),
    ]);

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
      technicalKeys,
      ...hero
    } = collection;
    heroData = hero;
    let hasMainCollection = hasVisibleSection(data.page, MAIN_COLLECTION_TYPE, {
      respectEmptyChildren: true,
    });
    mainCollection = {
      status: "ready",
      ...listingSlice(pathname, urlParams, products, {
        hasNextPage,
        endCursor,
      }),
      sourceHref: listingHref(pathname, urlParams),
      sortOptions: listingSortOptions(pathname, urlParams),
      totalCount: hasMainCollection
        ? readListingCount(handle, effectiveFilters)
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
  let directory = await loadNavigationDirectory(data);

  return (
    <div data-collection-design={isDesignMode ? "" : undefined}>
      <WeaversePage
        data={data}
        projectId={projectId}
        collection={heroData}
        directory={directory}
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
