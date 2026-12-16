import "server-only";

import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";
import {
  formatWeaverseNextSeoMetadata,
  getWeaverseNextSeoMetadata,
} from "@weaverse/hydrogen/next/server";
import type { Metadata } from "next";
import { tryParseUrl } from "@/lib/url";
import { isDeploymentPreview, isStudioRequest } from "./indexing";
import { siteBaseUrl } from "./site";

export const NO_INDEX = { robots: { index: false, follow: false } };

export function canonicalUrl(pathname: string, authored?: string | null) {
  let origin = siteBaseUrl();
  let value = authored?.trim();
  if (
    value &&
    !/[\\\p{Cc}]/u.test(value) &&
    !value.startsWith("//") &&
    (value.startsWith("/") || /^https?:\/\//i.test(value))
  ) {
    let override = tryParseUrl(value, origin);
    if (override && !override.username && !override.password) {
      override.hash = "";
      return override.href;
    }
  }

  let url = new URL(origin);
  url.pathname = pathname.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  return url.href;
}

type PageSeo = {
  pathname: string;
  title: string;
  description?: string | null;
  image?: string | null;
  type?: "website" | "article";
  page?: WeaverseNextLoaderData | null;
  noIndex?: boolean;
  selfCanonical?: boolean;
};

export function storefrontMetadata({
  pathname,
  title,
  description,
  image,
  type,
  page,
  noIndex,
  selfCanonical,
}: PageSeo): Metadata {
  let authored = getWeaverseNextSeoMetadata(page);
  let seo = page?.page?.seo;
  let fallback = formatWeaverseNextSeoMetadata({
    title: title.trim(),
    description: description?.trim() || undefined,
  });
  let configs = page?.configs;
  let requestInfo = configs?.requestInfo;
  let search =
    requestInfo &&
    typeof requestInfo === "object" &&
    "search" in requestInfo &&
    typeof requestInfo.search === "string"
      ? requestInfo.search
      : undefined;
  let preview =
    isDeploymentPreview() ||
    configs?.isDesignMode === true ||
    configs?.isPreviewMode === true ||
    configs?.isRevisionPreview === true ||
    isStudioRequest(new URLSearchParams(search));
  let canonical =
    preview || noIndex
      ? undefined
      : canonicalUrl(
          pathname,
          selfCanonical ? undefined : authored.alternates?.canonical,
        );
  let metadataBase = new URL(siteBaseUrl());
  let resolvedTitle = authored.title?.trim() || fallback.title;
  let resolvedDescription =
    authored.description?.trim() || fallback.description;
  let images = image ? [image] : undefined;
  let graph = authored.openGraph;
  let graphType = graph && "type" in graph ? graph.type : undefined;
  let socialImage = seo?.openGraph?.image?.trim();
  let twitterImage = seo?.twitter?.image?.trim();
  let card: "summary" | "summary_large_image" = seo?.twitter?.cardType
    ? seo.twitter.cardType === "summary_large_image"
      ? "summary_large_image"
      : "summary"
    : twitterImage || images
      ? "summary_large_image"
      : "summary";

  return {
    metadataBase,
    title: resolvedTitle,
    description: resolvedDescription,
    keywords: authored.keywords?.trim() || undefined,
    robots: preview || noIndex ? NO_INDEX.robots : authored.robots,
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      type: type ?? graphType ?? "website",
      title: seo?.openGraph?.title?.trim() || resolvedTitle,
      description: graph?.description?.trim() || resolvedDescription,
      url: canonical,
      images: socialImage ? [socialImage] : images,
    } as Metadata["openGraph"],
    twitter: {
      card,
      title: seo?.twitter?.title?.trim() || resolvedTitle,
      description: authored.twitter?.description?.trim() || resolvedDescription,
      images: twitterImage ? [twitterImage] : images,
    },
  };
}
