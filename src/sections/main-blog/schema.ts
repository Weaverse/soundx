import { createSchema } from "@weaverse/hydrogen/next";
import { DEFAULT_ARTICLES_METADATA_COLOR } from "@/sections/articles/schema";
import { headingLevelInput } from "@/sections/heading-level";
import { SECTION_LAYOUT_INPUTS } from "@/sections/section-layout";

export const BLOG_DEFAULTS = {
  heading: "",
  headingLevel: "h1",
  showBreadcrumb: true,
  showFeatured: true,
  showExcerpt: true,
  readMoreLabel: "Read More",
  showDate: true,
  showReadingTime: true,
  metadataColor: DEFAULT_ARTICLES_METADATA_COLOR,
  articleTitleHeadingLevel: "h2",
  loadMoreLabel: "Load More",
};

function toggle(
  name:
    | "showBreadcrumb"
    | "showFeatured"
    | "showExcerpt"
    | "showDate"
    | "showReadingTime",
  label: string,
) {
  return {
    type: "switch" as const,
    name,
    label,
    defaultValue: BLOG_DEFAULTS[name],
  };
}

function heading(
  name: "headingLevel" | "articleTitleHeadingLevel",
  label: string,
) {
  return {
    ...headingLevelInput(name, label),
    defaultValue: BLOG_DEFAULTS[name],
    helpText: "Choose the HTML heading level without changing its size.",
  };
}

export const schema = createSchema({
  type: "blogs",
  title: "Main Blog",
  limit: 1,
  enabled: ({ group, page }) => group === "body" && page.type === "BLOG",
  settings: [
    { group: "Layout", inputs: [...SECTION_LAYOUT_INPUTS] },
    {
      group: "Blog Header",
      inputs: [
        toggle("showBreadcrumb", "Show breadcrumb"),
        {
          type: "text",
          name: "heading",
          label: "Heading override",
          helpText: "Leave blank to use the Shopify blog title.",
          defaultValue: BLOG_DEFAULTS.heading,
        },
        heading("headingLevel", "Heading level"),
      ],
    },
    {
      group: "Featured Posts",
      inputs: [
        toggle("showFeatured", "Feature the four newest posts"),
        toggle("showExcerpt", "Show excerpts"),
        {
          type: "text",
          name: "readMoreLabel",
          label: "Read more label",
          defaultValue: BLOG_DEFAULTS.readMoreLabel,
        },
      ],
    },
    {
      group: "Article List",
      inputs: [
        toggle("showDate", "Show publication date"),
        toggle("showReadingTime", "Show estimated reading time"),
        {
          type: "color",
          name: "metadataColor",
          label: "Metadata text color",
          defaultValue: BLOG_DEFAULTS.metadataColor,
        },
        heading("articleTitleHeadingLevel", "Article title heading level"),
        {
          type: "text",
          name: "loadMoreLabel",
          label: "Load more label",
          defaultValue: BLOG_DEFAULTS.loadMoreLabel,
        },
      ],
    },
  ],
  presets: { ...BLOG_DEFAULTS },
});
