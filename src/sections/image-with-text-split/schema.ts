import { createSchema } from "@weaverse/hydrogen/next";
import { headingLevelInput } from "@/sections/heading-level";
import { SECTION_LAYOUT_INPUTS } from "@/sections/section-layout";

const TYPE = "image-with-text-split";
const SUBHEADING_TYPE = `${TYPE}--subheading`;
const HEADING_TYPE = `${TYPE}--heading`;
const PARAGRAPH_TYPE = `${TYPE}--paragraph`;
const BUTTON_TYPE = `${TYPE}--button`;
export const SPLIT_IMAGE_TYPE = `${TYPE}--image`;

const ALT_TEXT = "Black speaker on a stone coffee table in a living room";
const SUBHEADING = { content: "FEATURE COLLECTION" };
const HEADING = { content: "Tough and ready", headingLevel: "design-default" };
const PARAGRAPH = {
  content:
    "Rich sound, ready for whatever the day brings. Explore the latest speakers and headphones from SoundX.",
};
const BUTTON = { label: "Shop New Arrivals", url: "" };
const IMAGE = {
  desktopImage: {
    url: "/sections/image-with-text/speaker.png",
    width: 1254,
    height: 1254,
    altText: ALT_TEXT,
  },
  mobileImage: { url: "" },
  imagePosition: "center center",
  imageAltText: ALT_TEXT,
};

export const splitSubheadingSchema = createSchema({
  type: SUBHEADING_TYPE,
  title: "Subheading",
  limit: 1,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "content",
          label: "Subheading",
          defaultValue: SUBHEADING.content,
        },
      ],
    },
  ],
  presets: SUBHEADING,
});

export const splitHeadingSchema = createSchema({
  type: HEADING_TYPE,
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
          defaultValue: HEADING.content,
        },
        headingLevelInput(),
      ],
    },
  ],
  presets: HEADING,
});

export const splitParagraphSchema = createSchema({
  type: PARAGRAPH_TYPE,
  title: "Paragraph",
  limit: 2,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "textarea",
          name: "content",
          label: "Paragraph",
          defaultValue: PARAGRAPH.content,
        },
      ],
    },
  ],
  presets: PARAGRAPH,
});

export const splitButtonSchema = createSchema({
  type: BUTTON_TYPE,
  title: "Button",
  limit: 1,
  settings: [
    {
      group: "Button",
      inputs: [
        {
          type: "text",
          name: "label",
          label: "Label",
          defaultValue: BUTTON.label,
        },
        { type: "url", name: "url", label: "Link", defaultValue: BUTTON.url },
      ],
    },
  ],
  presets: BUTTON,
});

export const splitImageSchema = createSchema({
  type: SPLIT_IMAGE_TYPE,
  title: "Image",
  limit: 1,
  settings: [
    {
      group: "Image",
      inputs: [
        {
          type: "image",
          name: "desktopImage",
          label: "Desktop and tablet image",
          defaultValue: IMAGE.desktopImage,
        },
        {
          type: "image",
          name: "mobileImage",
          label: "Mobile image",
          helpText: "Uses the main image when left empty.",
          defaultValue: IMAGE.mobileImage,
        },
        {
          type: "position",
          name: "imagePosition",
          label: "Image position",
          defaultValue: IMAGE.imagePosition,
        },
        {
          type: "text",
          name: "imageAltText",
          label: "Image alternative text",
          helpText: "Leave blank for decorative images.",
          defaultValue: IMAGE.imageAltText,
        },
      ],
    },
  ],
  presets: IMAGE,
});

export const schema = createSchema({
  type: TYPE,
  title: "Image with Text",
  settings: [
    {
      group: "Layout",
      inputs: [
        {
          type: "select",
          name: "variant",
          label: "Variant",
          defaultValue: "default",
          configs: {
            options: [
              { label: "Default", value: "default" },
              { label: "Editorial", value: "editorial" },
            ],
          },
        },
        ...SECTION_LAYOUT_INPUTS.filter(
          ({ name }) => name === "verticalPadding",
        ),
      ],
    },
  ],
  childTypes: [
    SUBHEADING_TYPE,
    HEADING_TYPE,
    PARAGRAPH_TYPE,
    BUTTON_TYPE,
    SPLIT_IMAGE_TYPE,
  ],
  presets: {
    verticalPadding: "design-default",
    children: [
      { type: SUBHEADING_TYPE, ...SUBHEADING },
      { type: HEADING_TYPE, ...HEADING },
      { type: PARAGRAPH_TYPE, ...PARAGRAPH },
      { type: BUTTON_TYPE, ...BUTTON },
      { type: SPLIT_IMAGE_TYPE, ...IMAGE },
    ],
  },
});
