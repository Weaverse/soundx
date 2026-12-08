import "server-only";

import { gql } from "@shopify/hydrogen";
import type {
  DemoIcon,
  DemoInline,
  DemoRichBlock,
  ProductDemo,
} from "@/lib/storefront/product-demo";
import { tryParseUrl } from "@/lib/url";
import { createShopifyReadClient } from "./client";

const STORY_MEDIA = gql(`
  fragment SoundXStoryMedia on MetaobjectField {
    type
    reference {
      __typename
      ... on Metaobject {
        type
        alt: field(key: "alt_text") { type value }
        cropPosition: field(key: "crop_position") { type value }
        image: field(key: "image") {
          type
          reference {
            __typename
            ... on MediaImage { image { url altText } }
          }
        }
      }
    }
  }
`);

const PRODUCT_DEMO_QUERY = gql(
  `
  query SoundXProductDemo($handle: String!) {
    product(handle: $handle) {
      summary: metafield(namespace: "info", key: "summary") { type value }
      story: metafield(namespace: "content", key: "product_story") {
        type
        reference {
          __typename
          ... on Metaobject {
            type
            headline: field(key: "headline") { type value }
            introduction: field(key: "introduction") { type value }
            featuresHeading: field(key: "features_heading") { type value }
            momentsHeading: field(key: "moments_heading") { type value }
            storyBlocks: field(key: "story_blocks") {
              type value
              references(first: 2) {
                nodes {
                  __typename
                  ... on Metaobject {
                    id type
                    heading: field(key: "heading") { type value }
                    description: field(key: "description") { type value }
                    highlightHeading: field(key: "highlight_heading") { type value }
                    highlightDescription: field(key: "highlight_description") { type value }
                    media: field(key: "media") { ...SoundXStoryMedia }
                  }
                }
              }
            }
            features: field(key: "features") {
              type
              references(first: 9) {
                nodes {
                  __typename
                  ... on Metaobject {
                    id type
                    icon: field(key: "icon_key") { type value }
                    heading: field(key: "heading") { type value }
                    description: field(key: "description") { type value }
                  }
                }
              }
            }
            moments: field(key: "moments") {
              type
              references(first: 3) {
                nodes {
                  __typename
                  ... on Metaobject {
                    id type
                    media: field(key: "media") { ...SoundXStoryMedia }
                    heading: field(key: "heading") { type value }
                    description: field(key: "description") { type value }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  `,
  [STORY_MEDIA],
);

const SINGLE_LINE = "single_line_text_field";
const MULTI_LINE = "multi_line_text_field";
const STORY_ICONS = {
  "noise-cancel": "volume-x",
  battery: "battery-charging",
  "hi-res-audio": "headphones",
  equalizer: "sliders",
  multipoint: "radio",
  comfort: "heart",
  waveform: "waveform",
  shield: "shield",
  wireless: "wireless",
  portable: "portable",
  stereo: "stereo",
  fit: "fit",
  setup: "setup",
  organization: "organization",
  travel: "travel",
  ecosystem: "ecosystem",
} satisfies Record<string, DemoIcon>;
const RICH_HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

type Field = { type: string; value?: string | null };
type Reference<T> = { type: string; reference?: T | null };
type MediaReference = Reference<{
  __typename: string;
  type?: string;
  alt?: Field | null;
  cropPosition?: Field | null;
  image?: Reference<{
    __typename: string;
    image?: { url: string; altText: string | null } | null;
  }> | null;
}>;

function fieldValue(field: Field | null | undefined, type: string) {
  if (field?.type === type && typeof field.value === "string")
    return field.value;
}

function copy(field: Field | null | undefined, type: string) {
  return fieldValue(field, type)?.replace(/\r\n?/g, "\n").trim() || undefined;
}

function isCropPercentage(value: string) {
  return /^\d{1,3}(?:\.\d+)?%$/.test(value) && Number.parseFloat(value) <= 100;
}

function readCropPosition(field?: Field | null) {
  let parts = fieldValue(field, SINGLE_LINE)?.trim().toLowerCase().split(/\s+/);
  if (!parts || parts.length > 2) return "center";

  let [first, second] = parts;
  let horizontal = /^(left|center|right)$/;
  let vertical = /^(top|center|bottom)$/;
  if (!second) {
    return horizontal.test(first) ||
      vertical.test(first) ||
      isCropPercentage(first)
      ? first
      : "center";
  }
  if (
    ((horizontal.test(first) || isCropPercentage(first)) &&
      (vertical.test(second) || isCropPercentage(second))) ||
    (vertical.test(first) && horizontal.test(second))
  )
    return parts.join(" ");
  return "center";
}

function readImage(field?: MediaReference | null) {
  let asset = field?.reference;
  if (
    field?.type !== "metaobject_reference" ||
    asset?.__typename !== "Metaobject" ||
    asset.type !== "soundx_media_asset"
  )
    return undefined;

  let media = asset.image?.reference;
  let image =
    asset.image?.type === "file_reference" && media?.__typename === "MediaImage"
      ? media.image
      : undefined;
  let url = typeof image?.url === "string" ? tryParseUrl(image.url) : null;
  if (url?.protocol !== "https:" || url.username || url.password)
    return undefined;
  return {
    url: url.href,
    alt:
      fieldValue(asset.alt, SINGLE_LINE)?.trim() ??
      image?.altText?.trim() ??
      "",
  };
}

function richNode(value: unknown) {
  if (value && typeof value === "object" && !Array.isArray(value))
    return value as Record<string, unknown>;
}

function richChildren(node: Record<string, unknown>): unknown[] {
  return Array.isArray(node.children) ? node.children : [];
}

function richTextLeaf(value: unknown) {
  let node = richNode(value);
  if (node?.type !== "text" || typeof node.value !== "string" || !node.value)
    return [];
  return [
    {
      type: "text" as const,
      value: node.value,
      bold: node.bold === true,
      italic: node.italic === true,
    },
  ];
}

function safeStoryHref(value: unknown) {
  if (typeof value !== "string") return undefined;
  let href = value.trim();
  // Backslashes and control characters can change browser URL interpretation.
  if ([...href].some((char) => char === "\\" || char.charCodeAt(0) < 32))
    return undefined;
  if ((href.startsWith("/") && !href.startsWith("//")) || href.startsWith("#"))
    return href;
  let url = tryParseUrl(href);
  if (!url || url.username || url.password) return undefined;
  if (["https:", "http:", "mailto:", "tel:"].includes(url.protocol))
    return url.href;
}

function readRichInline(node: Record<string, unknown>): DemoInline[] {
  let children = richChildren(node).flatMap((value): DemoInline[] => {
    let link = richNode(value);
    if (link?.type !== "link") return richTextLeaf(value);
    let text = richChildren(link).flatMap(richTextLeaf);
    let href = safeStoryHref(link.url);
    if (!href || !text.some(({ value }) => value.trim())) return text;
    let title = typeof link.title === "string" ? link.title : undefined;
    return [{ type: "link", href, title, children: text }];
  });
  return children.some((child) => child.type === "link" || child.value.trim())
    ? children
    : [];
}

function readRichCopy(field: Field | null | undefined) {
  let value = fieldValue(field, "rich_text_field");
  if (!value) return undefined;
  let root: ReturnType<typeof richNode>;
  try {
    root = richNode(JSON.parse(value));
  } catch {
    return undefined;
  }
  if (root?.type !== "root") return undefined;
  let blocks = richChildren(root).flatMap((value): DemoRichBlock[] => {
    let node = richNode(value);
    if (!node) return [];
    if (node.type === "list") {
      if (node.listType !== "ordered" && node.listType !== "unordered")
        return [];
      let items = richChildren(node).flatMap((value) => {
        let item = richNode(value);
        if (item?.type !== "list-item") return [];
        let children = readRichInline(item);
        return children.length ? [children] : [];
      });
      return items.length
        ? [{ type: "list", ordered: node.listType === "ordered", items }]
        : [];
    }

    let children = readRichInline(node);
    if (!children.length) return [];
    if (node.type === "paragraph") return [{ type: "paragraph", children }];
    if (node.type === "heading" && typeof node.level === "number") {
      let tag = RICH_HEADINGS[node.level - 1];
      if (tag) return [{ type: "heading", tag, children }];
    }
    return [];
  });
  return blocks.length ? blocks : undefined;
}

function readRow(
  row?: {
    __typename: string;
    type?: string;
    heading?: Field | null;
    description?: Field | null;
    media?: MediaReference | null;
    highlightHeading?: Field | null;
    highlightDescription?: Field | null;
  } | null,
) {
  if (row?.__typename !== "Metaobject" || row.type !== "soundx_story_block")
    return undefined;
  let title = copy(row.heading, SINGLE_LINE);
  let body = readRichCopy(row.description);
  if (!title && !body) return undefined;
  let image = readImage(row.media);
  return {
    title,
    copy: body,
    image: image && {
      ...image,
      cropPosition: readCropPosition(row.media?.reference?.cropPosition),
    },
    insightTitle: copy(row.highlightHeading, SINGLE_LINE),
    insightBody: copy(row.highlightDescription, MULTI_LINE),
  };
}

function referenceNodes<T>(
  field?: {
    type: string;
    references?: { nodes: T[] } | null;
  } | null,
) {
  return field?.type === "list.metaobject_reference"
    ? (field.references?.nodes ?? [])
    : [];
}

function storyBlockIds(field: Field | null | undefined): unknown[] | undefined {
  let value = fieldValue(field, "list.metaobject_reference");
  if (!value) return undefined;
  try {
    let ids: unknown = JSON.parse(value);
    return Array.isArray(ids) ? ids : undefined;
  } catch {
    return undefined;
  }
}

export async function readProductDemo(
  handle: string,
): Promise<ProductDemo | undefined> {
  let { data } = await createShopifyReadClient().graphql(PRODUCT_DEMO_QUERY, {
    variables: { handle },
  });
  let product = data?.product;
  if (!product) return undefined;

  let reference = product.story?.reference;
  let story =
    product.story?.type === "metaobject_reference" &&
    reference?.__typename === "Metaobject" &&
    reference.type === "soundx_product_story"
      ? reference
      : undefined;
  let blocks = referenceNodes(story?.storyBlocks);
  let ids = storyBlockIds(story?.storyBlocks);
  // A reference the Storefront API cannot resolve may be omitted from nodes.
  let rowAt = (index: number) =>
    ids
      ? blocks.find(
          (node) => node?.__typename === "Metaobject" && node.id === ids[index],
        )
      : blocks[index];
  return {
    headline: copy(story?.headline, SINGLE_LINE),
    subheading: copy(story?.introduction, MULTI_LINE),
    summary:
      copy(product.summary, MULTI_LINE) ?? copy(product.summary, SINGLE_LINE),
    featuresHeading: copy(story?.featuresHeading, SINGLE_LINE),
    momentsHeading: copy(story?.momentsHeading, SINGLE_LINE),
    rows: { row1: readRow(rowAt(0)), row2: readRow(rowAt(1)) },
    features: referenceNodes(story?.features).flatMap((node) => {
      if (
        node?.__typename !== "Metaobject" ||
        node.type !== "soundx_story_feature"
      )
        return [];
      let title = copy(node.heading, SINGLE_LINE);
      let description = copy(node.description, MULTI_LINE);
      let key = copy(node.icon, SINGLE_LINE);
      let icon =
        key && Object.hasOwn(STORY_ICONS, key)
          ? STORY_ICONS[key as keyof typeof STORY_ICONS]
          : undefined;
      return title && description
        ? [{ id: node.id, title, description, icon }]
        : [];
    }),
    scenarios: referenceNodes(story?.moments).flatMap((node) => {
      if (
        node?.__typename !== "Metaobject" ||
        node.type !== "soundx_story_moment"
      )
        return [];
      let title = copy(node.heading, SINGLE_LINE);
      let image = readImage(node.media);
      let caption = copy(node.description, MULTI_LINE);
      return image && title ? [{ id: node.id, image, title, caption }] : [];
    }),
  };
}
