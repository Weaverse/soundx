import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteBaseUrl } from "@/lib/storefront/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();

  return {
    rules: { userAgent: "*", allow: ["/", "/products/"] },
    sitemap: new URL("/sitemap.xml", siteBaseUrl()).href,
  };
}
