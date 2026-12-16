import { createSchema } from "@weaverse/hydrogen/next";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { headingLevelInput } from "@/sections/heading-level";

export const schema = createSchema({
  type: "page-heading",
  title: "Page Heading",
  limit: 1,
  enabled: ({ group, page }) => group === "body" && page.type === "CUSTOM",
  settings: [
    {
      group: "Content",
      inputs: [
        { type: "text", name: "heading", label: "Heading", defaultValue: "" },
        headingLevelInput(),
      ],
    },
  ],
  presets: {
    heading: STATIC_CONTENT.about.title,
    headingLevel: "design-default",
  },
});
