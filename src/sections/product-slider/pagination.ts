import { selectedMarketParams } from "@/lib/storefront/market-selection";
import type { ListingSlice } from "@/sections/main-collection/data-context";

export function sliderPageParams(
  href: string | undefined,
  handle: string,
  seen?: ReadonlySet<string>,
  order?: "raw" | "ranked",
) {
  let prefix = `/collections/${encodeURIComponent(handle)}?`;
  if (!href?.startsWith(prefix) || href.includes("#")) return undefined;
  let params = new URLSearchParams(href.slice(prefix.length));
  let market = selectedMarketParams(params);
  let cursor = params.get("after");
  return params.size === market.size + 1 &&
    market.size !== 1 &&
    cursor?.trim() &&
    (!order || cursor.startsWith(`${order}.`)) &&
    !seen?.has(cursor)
    ? params
    : undefined;
}

export function appendSliderProducts(
  products: ListingSlice["products"],
  next: ListingSlice["products"],
) {
  let seen = new Set(products.map(({ id }) => id));
  return products.concat(
    next.filter(({ id }) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    }),
  );
}
