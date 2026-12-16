"use client";

import {
  createWeaverseNextClient,
  type WeaverseNextLoaderData,
  WeaverseNextProvider,
  WeaverseNextRenderer,
} from "@weaverse/hydrogen/next";

import type { ArticleDetail, BlogData } from "@/lib/storefront/blog";
import type { CollectionDirectoryData } from "@/lib/storefront/collection-directory";
import { COLLECTION_DIRECTORY_CONTEXT } from "@/sections/collection-directory/data-context";
import {
  COLLECTION_HERO_CONTEXT,
  type CollectionHeroData,
} from "@/sections/collection-hero/data-context";
import {
  MAIN_COLLECTION_CONTEXT,
  type MainCollectionData,
} from "@/sections/main-collection/data-context";
import type { ProductDataContext } from "@/sections/main-product/context";

import { WEAVERSE_COMPONENTS } from "./components";
import { clientRequestContext } from "./request-context";

type WeaversePageProps = {
  data: WeaverseNextLoaderData;
  projectId: string;
  directory?: CollectionDirectoryData;
  collection?: CollectionHeroData;
  mainCollection?: MainCollectionData;
  dataContext?:
    | ProductDataContext
    | { blog: BlogData }
    | { article: ArticleDetail };
};

export function WeaversePage({
  data,
  projectId,
  directory,
  collection,
  mainCollection,
  dataContext,
}: WeaversePageProps) {
  let resolvedProjectId =
    (data.configs?.projectId as string | undefined) ??
    (data.project?.id as string | undefined) ??
    projectId;

  let client = createWeaverseNextClient({
    components: WEAVERSE_COMPONENTS,
    projectId: resolvedProjectId,
    requestContext: clientRequestContext(data),
  });

  return (
    <WeaverseNextProvider client={client}>
      <COLLECTION_DIRECTORY_CONTEXT.Provider value={directory}>
        <COLLECTION_HERO_CONTEXT.Provider value={collection}>
          <MAIN_COLLECTION_CONTEXT.Provider value={mainCollection}>
            <WeaverseNextRenderer data={data} dataContext={dataContext} />
          </MAIN_COLLECTION_CONTEXT.Provider>
        </COLLECTION_HERO_CONTEXT.Provider>
      </COLLECTION_DIRECTORY_CONTEXT.Provider>
    </WeaverseNextProvider>
  );
}
