import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { isDeploymentPreview } from "@/lib/storefront/indexing";
import { siteBaseUrl } from "@/lib/storefront/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  if (isDeploymentPreview()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    // Leave search, cart, and query variants crawlable so bots see noindex/canonical.
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/account", "/checkout", "/admin"],
    },
    sitemap: new URL("/sitemap.xml", siteBaseUrl()).href,
  };
}
