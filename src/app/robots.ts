import type { MetadataRoute } from "next";
import { siteBaseUrl } from "@/lib/storefront/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/products/"] },
    sitemap: new URL("/sitemap.xml", siteBaseUrl()).href,
  };
}
