import { connection } from "next/server";
import type { ComponentProps } from "react";
import { searchForwardedParams } from "@/lib/storefront/search-browse-url";
import { NO_INDEX } from "@/lib/storefront/seo";
import { readSearchResults } from "@/lib/storefront/shopify/search";
import { WeaversePage } from "@/lib/weaverse/page";
import { type SearchParams, toSearchParams } from "@/lib/weaverse/request-info";
import { loadWeaversePage, weaverseProjectId } from "@/lib/weaverse/server";
import { studioRequestParams } from "@/lib/weaverse/studio-params";
import { SearchResults } from "./results";
import "./search-results.css";

export const metadata = {
  title: "Search",
  robots: { ...NO_INDEX.robots, follow: true },
};

// Keep the request-time results in the theme shell's HTML for native GET.
export const instant = false;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  let params = toSearchParams(await searchParams);
  let term = params.get("q") ?? "";
  // Browse state belongs to the route, not the SDK canvas identity. The SDK
  // replaces the live item tree when its request search string changes.
  let projectId = weaverseProjectId();
  let [results, composition] = await Promise.all([
    readSearchResults(params),
    loadWeaversePage({
      type: "CUSTOM",
      pathname: "/search",
      searchParams: studioRequestParams(params),
    }),
  ]);
  let state: ComponentProps<typeof SearchResults>["state"] =
    results.status === "idle"
      ? "initial"
      : results.status === "ready" &&
          results.totalCount === 0 &&
          !results.filters.chips.length &&
          !params.has("after") &&
          !params.has("before")
        ? "no-results"
        : "listing";

  return (
    <main>
      <SearchResults
        term={term}
        data={results.status === "idle" ? undefined : results}
        formParams={
          results.status === "idle"
            ? searchForwardedParams(params)
            : results.formParams
        }
        state={state}
      />
      {projectId && composition?.page && (
        <div className="soundx-search-composition">
          <WeaversePage data={composition} projectId={projectId} />
        </div>
      )}
    </main>
  );
}
