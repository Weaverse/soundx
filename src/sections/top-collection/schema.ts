import { createSchema } from "@weaverse/hydrogen/next";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { headingLevelInput } from "@/sections/heading-level";

export const TOP_COLLECTION_TYPE = "top-collection";

export const topCollectionSchema = createSchema({
  type: TOP_COLLECTION_TYPE,
  title: "Top Collection",
  limit: 1,
  enabled: ({ group, page }) => group === "body" && page.type === "PRODUCT",
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "heading",
          label: "Heading",
          defaultValue: STATIC_CONTENT.collection.topCollections,
        },
        headingLevelInput(),
      ],
    },
  ],
  presets: { heading: STATIC_CONTENT.collection.topCollections },
});
