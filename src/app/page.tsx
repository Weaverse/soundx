import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { storefrontMetadata } from "@/lib/storefront/seo";

import { WeaversePage } from "@/lib/weaverse/page";
import type { SearchParams } from "@/lib/weaverse/request-info";
import { loadWeaversePage, weaverseProjectId } from "@/lib/weaverse/server";
import { homeHeroSlideshowId } from "@/sections/slideshow/home-hero";

// Keep the current page visible until the homepage composition is ready.
export const instant = false;

type HomePageProps = {
  searchParams: Promise<SearchParams>;
};

const LOAD_HOME = cache((query: string) =>
  loadWeaversePage({
    type: "INDEX",
    pathname: "/",
    searchParams: JSON.parse(query),
  }),
);

async function resolveHome({ searchParams }: HomePageProps) {
  // Weaverse item loaders can create a Shopify request ID.
  await connection();
  return LOAD_HOME(JSON.stringify(await searchParams));
}

export async function generateMetadata(
  props: HomePageProps,
): Promise<Metadata> {
  let data = await resolveHome(props);
  if (!data) notFound();
  return storefrontMetadata({
    pathname: "/",
    title: "SoundX",
    description: "SoundX is an electronics and tech storefront.",
    page: data,
  });
}

export default async function HomePage(props: HomePageProps) {
  let projectId = weaverseProjectId();
  if (!projectId) notFound();
  let data = await resolveHome(props);

  if (!data) notFound();

  return (
    <WeaversePage
      data={data}
      projectId={projectId}
      homeHeroId={homeHeroSlideshowId(data)}
    />
  );
}
