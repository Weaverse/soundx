import type { ListingSlice } from "@/sections/main-collection/data-context";

export function sliderCursor(
  href: string | undefined,
  handle: string,
  seen?: ReadonlySet<string>,
  order?: "raw" | "ranked",
) {
  let prefix = `/collections/${encodeURIComponent(handle)}?`;
  if (!href?.startsWith(prefix) || href.includes("#")) return undefined;
  let entries = [...new URLSearchParams(href.slice(prefix.length))];
  let [key, cursor] = entries[0] ?? [];
  return entries.length === 1 &&
    key === "after" &&
    cursor?.trim() &&
    (!order || cursor.startsWith(`${order}.`)) &&
    !seen?.has(cursor)
    ? cursor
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
