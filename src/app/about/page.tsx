import {
  formatWeaverseNextSeoMetadata,
  getWeaverseNextSeoMetadata,
} from "@weaverse/hydrogen/next/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { resourceNotFound } from "@/lib/storefront/shopify/not-found";
import { siteBaseUrl } from "@/lib/storefront/site";
import { WeaversePage } from "@/lib/weaverse/page";
import type { SearchParams } from "@/lib/weaverse/request-info";
import { loadWeaversePage, weaverseProjectId } from "@/lib/weaverse/server";
import { AboutStudioCanvas } from "./studio-canvas";

export const instant = false;

type AboutProps = { searchParams: Promise<SearchParams> };

const LOAD_ABOUT = cache(async (query: string) => {
  let projectId = weaverseProjectId();
  if (!projectId) notFound();
  let data = await loadWeaversePage({
    type: "CUSTOM",
    pathname: "/about",
    handle: "about",
    searchParams: JSON.parse(query),
  });
  if (!data?.page) return resourceNotFound();
  return { data, projectId };
});

async function resolveAbout({ searchParams }: AboutProps) {
  await connection();
  return LOAD_ABOUT(JSON.stringify(await searchParams));
}

export async function generateMetadata(props: AboutProps): Promise<Metadata> {
  let { data } = await resolveAbout(props);
  let metadata = getWeaverseNextSeoMetadata(data);
  let fallback = formatWeaverseNextSeoMetadata({
    title: STATIC_CONTENT.about.title,
    canonicalUrl: new URL("/about", siteBaseUrl()).href,
  });
  let canonical = metadata.alternates?.canonical?.trim();
  return {
    ...metadata,
    title: metadata.title?.trim() || fallback.title,
    alternates:
      canonical && /^https?:\/\//i.test(canonical) && URL.canParse(canonical)
        ? { canonical }
        : fallback.alternates,
  };
}

export default async function AboutPage(props: AboutProps) {
  let { data, projectId } = await resolveAbout(props);
  return (
    <main className="bg-surface-subtle">
      {data.configs?.isDesignMode === true ? (
        <AboutStudioCanvas data={data} projectId={projectId} />
      ) : (
        <WeaversePage data={data} projectId={projectId} />
      )}
    </main>
  );
}
