import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense } from "react";

import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import type { CollectionDirectoryData } from "@/lib/storefront/collection-directory";
import { NO_INDEX, storefrontMetadata } from "@/lib/storefront/seo";
import { readCollectionDirectory } from "@/lib/storefront/shopify/collections";
import { WeaversePage } from "@/lib/weaverse/page";
import type { SearchParams } from "@/lib/weaverse/request-info";
import { loadWeaversePage, weaverseProjectId } from "@/lib/weaverse/server";
import {
  CollectionDirectoryHeading,
  CollectionDirectoryMessage,
} from "@/sections/collection-directory/copy";

const PATHNAME = "/collections";

type CollectionsPageProps = {
  searchParams: Promise<SearchParams>;
};

async function loadDirectory(): Promise<CollectionDirectoryData> {
  try {
    return { status: "ready", tiles: await readCollectionDirectory() };
  } catch {
    return { status: "error" };
  }
}

async function loadDirectoryPage(query: SearchParams) {
  let projectId = weaverseProjectId();
  if (!projectId) return null;

  let [data, directory] = await Promise.all([
    loadWeaversePage({
      type: "COLLECTION_LIST",
      pathname: PATHNAME,
      searchParams: query,
    }),
    loadDirectory(),
  ]);

  return data?.page ? { data, directory, projectId } : null;
}

const DIRECTORY_READS = cache(
  () => new Map<string, ReturnType<typeof loadDirectoryPage>>(),
);

async function resolveDirectory({ searchParams }: CollectionsPageProps) {
  await connection();
  let query = await searchParams;
  // Metadata and the page can receive different wrappers for the same query.
  let key = JSON.stringify(query);
  let reads = DIRECTORY_READS();
  let result = reads.get(key);
  if (!result) {
    result = loadDirectoryPage(query);
    reads.set(key, result);
  }
  return result;
}

export async function generateMetadata(
  props: CollectionsPageProps,
): Promise<Metadata> {
  let result = await resolveDirectory(props);
  if (!result) return NO_INDEX;

  let { data, directory } = result;
  return storefrontMetadata({
    pathname: PATHNAME,
    title: STATIC_CONTENT.collections.heading,
    page: data,
    noIndex:
      directory.status === "error" ||
      data.isFallback === true ||
      data.page.isFallback === true,
  });
}

async function CollectionDirectoryContent(props: CollectionsPageProps) {
  let result = await resolveDirectory(props);
  if (!result) notFound();
  let { data, directory, projectId } = result;

  return (
    <WeaversePage data={data} projectId={projectId} directory={directory} />
  );
}

export default function AllCollectionsPage({
  searchParams,
}: CollectionsPageProps) {
  return (
    <>
      <CollectionDirectoryHeading />
      <Suspense fallback={<CollectionDirectoryMessage state="loading" />}>
        <CollectionDirectoryContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
