import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { resourceNotFound } from "@/lib/storefront/shopify/not-found";
import { storefrontMetadata } from "@/lib/storefront/seo";
import { WeaversePage } from "@/lib/weaverse/page";
import type { SearchParams } from "@/lib/weaverse/request-info";
import { loadWeaversePage, weaverseProjectId } from "@/lib/weaverse/server";
import { ContactStudioCanvas } from "./studio-canvas";
import "./contact.css";

export const instant = false;

type ContactProps = { searchParams: Promise<SearchParams> };

const LOAD_CONTACT = cache(async (query: string) => {
  let projectId = weaverseProjectId();
  if (!projectId) notFound();
  let data = await loadWeaversePage({
    type: "CUSTOM",
    pathname: "/contact",
    handle: "contact",
    searchParams: JSON.parse(query),
  });
  if (!data?.page) return resourceNotFound();
  return { data, projectId };
});

async function resolveContact({ searchParams }: ContactProps) {
  await connection();
  return LOAD_CONTACT(JSON.stringify(await searchParams));
}

export async function generateMetadata(props: ContactProps): Promise<Metadata> {
  let { data } = await resolveContact(props);
  return storefrontMetadata({
    pathname: "/contact",
    title: STATIC_CONTENT.contactPage.title,
    description:
      "Contact SoundX for help with products, orders, or store information.",
    page: data,
  });
}

export default async function ContactPage(props: ContactProps) {
  let { data, projectId } = await resolveContact(props);
  return (
    <main className="soundx-contact bg-surface-subtle">
      {data.configs?.isDesignMode === true ? (
        <ContactStudioCanvas data={data} projectId={projectId} />
      ) : (
        <WeaversePage data={data} projectId={projectId} />
      )}
    </main>
  );
}
