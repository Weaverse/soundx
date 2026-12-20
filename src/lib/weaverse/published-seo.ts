import "server-only";

import {
  createWeaverseNextServerClient,
  getWeaverseNextSeoMetadata,
} from "@weaverse/hydrogen/next/server";
import { canonicalUrl } from "@/lib/storefront/seo";
import { buildSdkEnv } from "./env";
import { buildRequestContext, type RequestContextInput } from "./request-info";

export type PublishedSeoCandidate = Pick<
  RequestContextInput,
  "type" | "handle" | "pathname"
>;

const PAGE_BATCH_SIZE = 8;

export async function readPublishedSitemapUrls(
  candidates: PublishedSeoCandidate[],
): Promise<string[]> {
  let env = buildSdkEnv(process.env);
  let projectId = env.WEAVERSE_PROJECT_ID;
  if (!projectId) return [];

  let seenUrls = new Set<string>();
  let urls: string[] = [];
  for (let start = 0; start < candidates.length; start += PAGE_BATCH_SIZE) {
    let batch = candidates.slice(start, start + PAGE_BATCH_SIZE);
    let results = await Promise.all(
      batch.map(async ({ type, handle, pathname }) => {
        let url = canonicalUrl(pathname);
        if (seenUrls.has(url)) return null;
        seenUrls.add(url);

        let requestContext = buildRequestContext({
          headers: new Headers(),
          type,
          handle,
          pathname,
        });
        requestContext.url = url;
        let client = createWeaverseNextServerClient({
          env,
          projectId,
          requestContext,
          components: [],
          throwPageLoadFailures: true,
        });
        let data = await client.loadPage({
          type,
          handle,
          cache: { revalidate: 60, tags: ["weaverse:page"] },
        });
        // Unassigned routes yield a fallback. In strict SDK mode, null
        // means the configured project itself was not found.
        if (!data) {
          throw new Error("Could not find the configured Weaverse project.");
        }
        let { page } = data;
        if (
          data.isFallback === true ||
          page.isFallback === true ||
          (typeof page.id === "string" && page.id.startsWith("fallback_page_"))
        ) {
          return null;
        }
        let { robots, alternates } = getWeaverseNextSeoMetadata(data);
        if (!robots.index) return null;
        // Articles deliberately use their internal storefront canonical.
        let authored = alternates?.canonical;
        if (
          type !== "ARTICLE" &&
          authored &&
          canonicalUrl(pathname, authored) !== url
        ) {
          return null;
        }
        return url;
      }),
    );
    for (let url of results) {
      if (url) urls.push(url);
    }
  }
  return urls;
}
