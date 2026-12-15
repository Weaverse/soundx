import { createSchema } from "@weaverse/hydrogen/next";
import { headingLevelInput } from "@/sections/heading-level";
import { SECTION_LAYOUT_INPUTS } from "@/sections/section-layout";

export type TestimonialsLayout = "split" | "carousel";

export const TESTIMONIAL_TYPES = {
  root: "testimonials",
  heading: "testimonials--heading",
  item: "testimonials--item",
};

export const TESTIMONIAL_DEFAULTS = {
  layout: "split" as TestimonialsLayout,
  heading: "Customer experiences",
  image: { url: "" },
  imageLabelColor: "#FFFFFF",
  rating: 0,
};

export const testimonialsHeadingSchema = createSchema({
  type: TESTIMONIAL_TYPES.heading,
  title: "Heading",
  limit: 1,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "content",
          label: "Heading",
          defaultValue: TESTIMONIAL_DEFAULTS.heading,
        },
        headingLevelInput(),
      ],
    },
  ],
});

export const testimonialsItemSchema = createSchema({
  type: TESTIMONIAL_TYPES.item,
  title: "Testimonial",
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "previewKey",
          defaultValue: "",
          condition: () => false,
        },
        {
          type: "image",
          name: "image",
          label: "Image",
          defaultValue: TESTIMONIAL_DEFAULTS.image,
        },
        {
          type: "text",
          name: "imageAlt",
          label: "Image alternative text",
          defaultValue: "",
        },
        {
          type: "text",
          name: "imageLabel",
          label: "Image label",
          defaultValue: "",
        },
        {
          type: "color",
          name: "imageLabelColor",
          label: "Image label color",
          defaultValue: TESTIMONIAL_DEFAULTS.imageLabelColor,
        },
        {
          type: "textarea",
          name: "quote",
          label: "Quote",
          defaultValue: "",
        },
        {
          type: "text",
          name: "author",
          label: "Author",
          defaultValue: "",
        },
        {
          type: "range",
          name: "rating",
          label: "Rating",
          defaultValue: TESTIMONIAL_DEFAULTS.rating,
          configs: { min: 0, max: 5, step: 1 },
          helpText: "Set to 0 to hide the rating.",
        },
      ],
    },
  ],
});

export const schema = createSchema({
  type: TESTIMONIAL_TYPES.root,
  title: "Testimonials",
  childTypes: [TESTIMONIAL_TYPES.heading, TESTIMONIAL_TYPES.item],
  settings: [
    {
      group: "Layout",
      inputs: [
        {
          type: "select",
          name: "layout",
          label: "Layout",
          defaultValue: TESTIMONIAL_DEFAULTS.layout,
          configs: {
            options: [
              { value: "split", label: "Image beside quote" },
              { value: "carousel", label: "Centered carousel" },
            ],
          },
        },
        {
          type: "select",
          name: "responsiveProfile",
          label: "Responsive layout",
          defaultValue: "default",
          condition: (data: { layout?: TestimonialsLayout }) =>
            (data.layout ?? TESTIMONIAL_DEFAULTS.layout) === "split",
          configs: {
            options: [
              { value: "default", label: "Default" },
              { value: "contact", label: "Contact page" },
            ],
          },
        },
        SECTION_LAYOUT_INPUTS[1],
      ],
    },
  ],
  presets: {
    layout: TESTIMONIAL_DEFAULTS.layout,
    children: [
      { type: TESTIMONIAL_TYPES.heading },
      { type: TESTIMONIAL_TYPES.item, previewKey: "man" },
      { type: TESTIMONIAL_TYPES.item, previewKey: "product" },
      { type: TESTIMONIAL_TYPES.item, previewKey: "woman" },
    ],
  },
});
