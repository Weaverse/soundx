import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { blogPath } from "@/lib/storefront/blog";
import { isDeploymentPreview } from "@/lib/storefront/indexing";
import { canonicalUrl } from "@/lib/storefront/seo";
import { readShopPolicies } from "@/lib/storefront/shopify/policies";
import { getProductHref } from "@/lib/storefront/shopify/product-card";
import { readSitemapCatalog } from "@/lib/storefront/shopify/sitemap";
import {
  type PublishedSeoCandidate,
  readPublishedSitemapUrls,
} from "@/lib/weaverse/published-seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  if (isDeploymentPreview()) return [];

  let [{ products, collections, blogs, articles }, policies] =
    await Promise.all([readSitemapCatalog(), readShopPolicies()]);
  let candidates: PublishedSeoCandidate[] = [
    { type: "INDEX", pathname: "/" },
    { type: "ALL_PRODUCTS", pathname: "/products" },
    { type: "COLLECTION_LIST", pathname: "/collections" },
    { type: "CUSTOM", pathname: "/about", handle: "about" },
    { type: "CUSTOM", pathname: "/contact", handle: "contact" },
  ];
  for (let handle of products) {
    candidates.push({
      type: "PRODUCT",
      pathname: getProductHref(handle),
      handle,
    });
  }
  for (let handle of collections) {
    candidates.push({
      type: "COLLECTION",
      pathname: `/collections/${encodeURIComponent(handle)}`,
      handle,
    });
  }
  for (let handle of blogs) {
    candidates.push({ type: "BLOG", pathname: blogPath(handle), handle });
  }
  for (let { handle, blog } of articles) {
    candidates.push({
      type: "ARTICLE",
      pathname: blogPath(blog.handle, handle),
      handle,
    });
  }

  let urls = new Set(await readPublishedSitemapUrls(candidates));
  for (let { handle } of policies) {
    urls.add(canonicalUrl(`/policies/${encodeURIComponent(handle)}`));
  }
  return Array.from(urls, (url) => ({ url }));
}
