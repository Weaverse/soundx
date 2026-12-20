import {
  listingSlice,
  readAfter,
  readMainCatalog,
  readMainCollection,
} from "@/lib/storefront/shopify/main-collection";
import { readSearchResults } from "@/lib/storefront/shopify/search";
import type { ListingSlice } from "@/sections/main-collection/data-context";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ listing: string[] }> },
) {
  let [scope, handle, ...rest] = (await params).listing;
  let query = new URL(request.url).searchParams;
  if (!readAfter(query)) return new Response(null, { status: 400 });

  try {
    let slice: ListingSlice;
    if (scope === "products" && handle === undefined) {
      slice = await readMainCatalog(query, { includeMetadata: false, request });
    } else if (scope === "search" && handle === undefined) {
      let result = await readSearchResults(query, {
        includeMetadata: false,
        request,
      });
      if (result.status !== "ready") {
        return new Response(null, {
          status: result.status === "idle" ? 400 : 502,
        });
      }
      slice = { products: result.products, nextHref: result.nextHref };
    } else if (scope === "collections" && handle && !rest.length) {
      let { collection, locale } = await readMainCollection(
        handle,
        query,
        request,
      );
      if (!collection) {
        return new Response(null, { status: collection === null ? 404 : 502 });
      }
      slice = listingSlice(
        `/collections/${encodeURIComponent(handle)}`,
        query,
        collection.products,
        collection,
        locale,
      );
    } else {
      return new Response(null, { status: 404 });
    }
    return Response.json(slice, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
