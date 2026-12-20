import type { Metadata } from "next";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import sanitizeHtml from "sanitize-html";
import { NO_INDEX, storefrontMetadata } from "@/lib/storefront/seo";
import { resourceNotFound } from "@/lib/storefront/shopify/not-found";
import { readShopPolicies } from "@/lib/storefront/shopify/policies";

type PolicyPageProps = {
  params: Promise<{ handle: string }>;
};

let readPolicy = cache(async (handle: string) =>
  (await readShopPolicies()).find((policy) => policy.handle === handle),
);

export async function generateMetadata({
  params,
}: PolicyPageProps): Promise<Metadata> {
  await connection();
  let { handle } = await params;
  let policy = await readPolicy(handle);
  if (!policy) return NO_INDEX;
  return storefrontMetadata({
    pathname: `/policies/${encodeURIComponent(policy.handle)}`,
    title: policy.title,
    description: `${policy.title} for SoundX.`,
  });
}

async function PolicyContent({ params }: PolicyPageProps) {
  await connection();
  let { handle } = await params;
  let policy = await readPolicy(handle);

  if (!policy) return resourceNotFound();

  let html = sanitizeHtml(policy.body, {
    allowedAttributes: { a: ["href", "title"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
  });

  return (
    <article className="mx-auto w-full max-w-3xl px-page-mobile py-section-mobile md:px-page-tablet md:py-section-wide">
      <h1 className="mb-8 font-heading text-heading-h4 text-text-main md:text-heading-h2">
        {policy.title}
      </h1>
      <div
        className="space-y-4 wrap-break-word font-body leading-relaxed text-text-main [&_a]:underline [&_h2]:font-semibold [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:ps-6 [&_ul]:list-disc [&_ul]:ps-6"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: The Shopify HTML is sanitized before rendering.
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </article>
  );
}

export default function PolicyPage(props: PolicyPageProps) {
  return (
    <main>
      <Suspense fallback={null}>
        <PolicyContent {...props} />
      </Suspense>
    </main>
  );
}
