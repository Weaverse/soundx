import { createSchema } from "@weaverse/hydrogen/next";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { headingLevelInput } from "@/sections/heading-level";

export const CUSTOMER_REVIEWS_TYPE = "customer-reviews";

export const CUSTOMER_REVIEWS_DEFAULTS = {
  heading: STATIC_CONTENT.customerReviews.heading,
  headingLevel: "design-default",
  description: STATIC_CONTENT.customerReviews.description,
  showWriteReview: true,
};

export const schema = createSchema({
  type: CUSTOMER_REVIEWS_TYPE,
  title: "Customer Reviews",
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
          defaultValue: CUSTOMER_REVIEWS_DEFAULTS.heading,
        },
        headingLevelInput(),
        {
          type: "textarea",
          name: "description",
          label: "Description",
          defaultValue: CUSTOMER_REVIEWS_DEFAULTS.description,
        },
        {
          type: "switch",
          name: "showWriteReview",
          label: "Show Write a Review",
          defaultValue: CUSTOMER_REVIEWS_DEFAULTS.showWriteReview,
          helpText:
            "Controls the button only. Live submissions require server configuration.",
        },
      ],
    },
  ],
  presets: CUSTOMER_REVIEWS_DEFAULTS,
});
