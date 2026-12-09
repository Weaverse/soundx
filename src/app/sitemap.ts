import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { readShopPolicies } from "@/lib/storefront/shopify/policies";
import { getProductHref } from "@/lib/storefront/shopify/product-card";
import { readSitemapCatalog } from "@/lib/storefront/shopify/sitemap";
import { siteBaseUrl } from "@/lib/storefront/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  let origin = siteBaseUrl();
  let [{ products, collections }, policies] = await Promise.all([
    readSitemapCatalog(),
    // Preserve the catalog sitemap if the policy lookup fails.
    readShopPolicies().catch(() => []),
  ]);
  let paths = [
    "/",
    "/products",
    "/collections",
    ...products.map(getProductHref),
    ...collections.map(
      (handle) => `/collections/${encodeURIComponent(handle)}`,
    ),
    ...policies.map(({ handle }) => `/policies/${encodeURIComponent(handle)}`),
  ];

  return Array.from(new Set(paths), (path) => ({
    url: new URL(path, origin).href,
  }));
}
