import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";

import { SECTION_SCHEMAS } from "./section-schemas";

export function hasVisibleSection(
  page: WeaverseNextLoaderData["page"],
  type: string,
  { respectEmptyChildren = false, respectDeleted = false } = {},
) {
  let items = new Map(page.items.map((item) => [item.id, item]));
  let rootId =
    page.rootId ??
    page.items.find((item) => item.type === "main")?.id ??
    page.items[0]?.id ??
    page.id;
  let visited = new Set<string>();

  function visit(id: string): boolean {
    let item = items.get(id);
    if (!item || visited.has(id)) return false;
    visited.add(id);

    // The SDK flattens settings before rendering, with top-level fields winning.
    let { __hidden, children, childIds, deleted, deletedAt } = {
      ...item.data,
      ...item,
    };
    if (__hidden || (respectDeleted && (deletedAt || deleted === true)))
      return false;
    if (item.type === type) return true;

    let schema = SECTION_SCHEMAS.find(({ type }) => type === item.type);
    if (item.type !== "main" && !schema?.childTypes?.length) return false;

    return children && (respectEmptyChildren || children.length > 0)
      ? children.some((child) => visit(child.id))
      : Array.isArray(childIds) && childIds.some(visit);
  }

  return visit(rootId);
}
