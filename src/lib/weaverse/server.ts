import "server-only";

import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { headers } from "next/headers";
import type { CollectionDirectoryData } from "@/lib/storefront/collection-directory";
import {
  isDeploymentPreview,
  isStudioRequest,
} from "@/lib/storefront/indexing";
import { readCollectionDirectory } from "@/lib/storefront/shopify/collections";
import { COLLECTION_NAVIGATION_TYPE } from "@/sections/collection-navigation/schema";
import { applyImageWithTextPreviewPreset } from "@/sections/image-with-text/preview";

import { applyContentBlockPreviewPreset } from "./content-block-preview";
import { buildSdkEnv } from "./env";
import {
  buildRequestContext,
  type RequestContextInput,
  toSearchParams,
} from "./request-info";
import { hasVisibleSection } from "./section-visibility";
import { WEAVERSE_SERVER_COMPONENTS } from "./server-components";
import { isStudioCanvasPath } from "./studio-params";
import { themeSchema } from "./theme-schema";

export function weaverseProjectId(): string | null {
  let projectId = process.env.WEAVERSE_PROJECT_ID?.trim();
  return projectId || null;
}

export type LoadWeaversePageOptions = Omit<RequestContextInput, "headers">;

function previewFetch(searchParams: LoadWeaversePageOptions["searchParams"]) {
  if (
    !isDeploymentPreview() &&
    !isStudioRequest(toSearchParams(searchParams))
  ) {
    return undefined;
  }
  return (...[input, init]: Parameters<typeof fetch>) => {
    if (!init) return fetch(input, { cache: "no-store" });
    // Next treats an explicit revalidate and no-store as conflicting options.
    let { next: _next, ...options } = init as RequestInit & { next?: unknown };
    return fetch(input, { ...options, cache: "no-store" });
  };
}

export async function loadNavigationDirectory(
  { configs, page }: WeaverseNextLoaderData,
  sectionType = COLLECTION_NAVIGATION_TYPE,
): Promise<CollectionDirectoryData | undefined> {
  let isNavigationPreview =
    configs?.isPreviewMode === true && configs.sectionType === sectionType;
  let useAuthoredVisibility = sectionType !== COLLECTION_NAVIGATION_TYPE;
  if (
    configs?.isDesignMode !== true &&
    !isNavigationPreview &&
    !hasVisibleSection(page, sectionType, {
      respectEmptyChildren: useAuthoredVisibility,
      respectDeleted: useAuthoredVisibility,
    })
  ) {
    return undefined;
  }

  try {
    return { status: "ready", tiles: await readCollectionDirectory() };
  } catch {
    return { status: "error" };
  }
}

export async function loadWeaversePage({
  type,
  handle,
  pathname,
  searchParams,
  locale,
}: LoadWeaversePageOptions) {
  try {
    let projectId = weaverseProjectId();

    if (!projectId) {
      return null;
    }

    let requestHeaders = await headers();

    let requestContext = buildRequestContext({
      headers: new Headers(requestHeaders),
      type,
      handle,
      pathname,
      searchParams,
      locale,
    });

    let client = createWeaverseNextServerClient({
      env: buildSdkEnv(process.env),
      throwPageLoadFailures: type === "ARTICLE",
      fetch: previewFetch(searchParams),
      projectId,
      requestContext,
      components: WEAVERSE_SERVER_COMPONENTS,
      themeSchema,
    });

    let data = await client.loadPage({
      type,
      handle,
      cache: {
        revalidate: 60,
        tags: ["weaverse:page"],
      },
    });
    let pageId = data?.page?.id;
    let isCanvas = type === "CUSTOM" && isStudioCanvasPath(pathname);
    let authoredTree = isCanvas || type === "BLOG" || type === "ARTICLE";
    // The Next SDK synthesizes an ID for a missing page. The Builder may also
    // include an explicit fallback flag.
    let isFallback =
      (typeof pageId === "string" && pageId.startsWith("fallback_page_")) ||
      (authoredTree &&
        (data?.isFallback === true || data?.page?.isFallback === true));

    if (
      isFallback &&
      !(
        (type === "COLLECTION" ||
          type === "ALL_PRODUCTS" ||
          type === "PRODUCT" ||
          authoredTree) &&
        data?.configs?.isDesignMode === true
      )
    ) {
      return null;
    }
    if (!data) return null;
    if (authoredTree && data.page) {
      let [root] = data.page.items;
      if (
        isCanvas &&
        isFallback &&
        pageId?.startsWith("fallback_page_") &&
        data.page.items.length === 1 &&
        root?.type === "main" &&
        root.id === data.page.rootId
      ) {
        // The SDK gives each missing-page response a random root and page ID.
        // Keep the empty Design Mode canvas mounted across query navigation.
        let resolvedProjectId =
          typeof data.configs?.projectId === "string"
            ? data.configs.projectId
            : projectId;
        let rootId = `soundx-${pathname.slice(1)}-main-${resolvedProjectId}`;
        data.page.id = `fallback_page_${rootId}`;
        data.page.rootId = rootId;
        data.page.items = [{ ...root, id: rootId }];
      }
      data.page.items = data.page.items.map((item) => {
        let { deletedAt, deleted, children, childIds } = {
          ...item.data,
          ...item,
        };
        // The renderer falls back to legacy childIds for an empty child list.
        if (
          Array.isArray(children) &&
          Array.isArray(childIds) &&
          childIds.length
        ) {
          item = { ...item, childIds: [] };
        }
        return deletedAt || deleted === true
          ? { ...item, __hidden: true }
          : item;
      });
    }
    return applyContentBlockPreviewPreset(
      applyImageWithTextPreviewPreset(data),
    );
  } catch (error) {
    if (type === "ARTICLE") throw error;
    return null;
  }
}

export async function loadWeaverseThemeSettings(
  options: LoadWeaversePageOptions,
) {
  try {
    let projectId = weaverseProjectId();

    if (!projectId) {
      return null;
    }
    let requestHeader = new Headers(await headers());
    if (options.pathname === "/account") {
      requestHeader.delete("cookie");
      requestHeader.delete("authorization");
      requestHeader.delete("referer");
    }

    let requestContext = buildRequestContext({
      headers: requestHeader,
      type: options.type,
      handle: options.handle,
      pathname: options.pathname,
      searchParams: options.searchParams,
      locale: options.locale,
    });
    let client = createWeaverseNextServerClient({
      env: buildSdkEnv(process.env),
      fetch: previewFetch(options.searchParams),
      projectId,
      requestContext,
      components: WEAVERSE_SERVER_COMPONENTS,
      themeSchema,
    });

    return (await client.loadThemeSettings()) ?? null;
  } catch {
    return null;
  }
}
