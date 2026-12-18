import type { WeaverseNextLoaderData } from "@weaverse/hydrogen/next";

type Page = WeaverseNextLoaderData["page"];
type Item = Page["items"][number];

function childIds(item: Item): string[] {
  if (
    Array.isArray(item.children) &&
    (item.children.length ||
      item.type === "main" ||
      item.data?.useContentBlocks === true)
  ) {
    return item.children.map(({ id }) => id);
  }
  return Array.isArray(item.childIds) ? item.childIds : [];
}

function visible(item: Item) {
  let { __hidden, deleted, deletedAt } = { ...item.data, ...item };
  return !__hidden && deleted !== true && !deletedAt;
}

function hasImage(value: unknown) {
  return (
    typeof value === "object" &&
    value !== null &&
    "url" in value &&
    Boolean(value.url)
  );
}

export function homeHeroSlideshowId({ page, configs }: WeaverseNextLoaderData) {
  if (
    configs?.isDesignMode ||
    configs?.isPreviewMode ||
    configs?.isRevisionPreview
  )
    return undefined;
  let items = new Map(page.items.map((item) => [item.id, item]));
  let root =
    (page.rootId ? items.get(page.rootId) : undefined) ?? page.items[0];
  if (!root) return undefined;

  for (let id of root.type === "main" ? childIds(root) : [root.id]) {
    let section = items.get(id);
    if (!section || !visible(section)) continue;
    if (section.type !== "slideshow") return undefined;
    for (let slideId of childIds(section)) {
      let slide = items.get(slideId);
      if (slide?.type !== "slideshow-slide" || !visible(slide)) continue;
      let { desktopImage, mobileImage } = { ...slide.data, ...slide };
      if (hasImage(desktopImage) || hasImage(mobileImage)) return section.id;
    }
  }
  return undefined;
}
