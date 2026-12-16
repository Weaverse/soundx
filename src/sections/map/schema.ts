import { createSchema } from "@weaverse/hydrogen/next";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { headingLevelInput } from "@/sections/heading-level";

const MAP_HEIGHTS = [
  { label: "Design default", value: "design-default" },
  { label: "Small", value: "small" },
  { label: "Medium", value: "medium" },
  { label: "Large", value: "large" },
] as const;

const MAP_ALIGNMENTS = [
  { label: "Left", value: "left" },
  { label: "Center", value: "center" },
  { label: "Right", value: "right" },
] as const;

export type MapHeight = (typeof MAP_HEIGHTS)[number]["value"];
export type MapAlignment = (typeof MAP_ALIGNMENTS)[number]["value"];

export const mapHeadingSchema = createSchema({
  type: "map--heading",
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
          defaultValue: STATIC_CONTENT.map.heading,
        },
        headingLevelInput(),
      ],
    },
  ],
  presets: { content: STATIC_CONTENT.map.heading },
});

export const mapAddressSchema = createSchema({
  type: "map--address",
  title: "Address",
  limit: 1,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "label",
          label: "Label",
          defaultValue: STATIC_CONTENT.map.address,
        },
      ],
    },
  ],
  presets: { label: STATIC_CONTENT.map.address },
});

export const mapOpeningHoursSchema = createSchema({
  type: "map--opening-hours",
  title: "Opening hours",
  limit: 1,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "label",
          label: "Label",
          defaultValue: STATIC_CONTENT.map.openingHours,
        },
        {
          type: "textarea",
          name: "content",
          label: "Opening hours",
          defaultValue: "",
        },
      ],
    },
  ],
  presets: { label: STATIC_CONTENT.map.openingHours, content: "" },
});

export const mapDirectionsSchema = createSchema({
  type: "map--directions",
  title: "Get Directions",
  limit: 1,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "label",
          label: "Label",
          defaultValue: STATIC_CONTENT.map.directions,
        },
      ],
    },
  ],
  presets: { label: STATIC_CONTENT.map.directions },
});

const MAP_CHILD_TYPES = [
  mapHeadingSchema.type,
  mapAddressSchema.type,
  mapOpeningHoursSchema.type,
  mapDirectionsSchema.type,
];

export const schema = createSchema({
  type: "map",
  title: "Map",
  childTypes: MAP_CHILD_TYPES,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "address",
          label: "Address",
          defaultValue: "",
        },
      ],
    },
    {
      group: "Layout",
      inputs: [
        {
          type: "select",
          name: "layout",
          label: "Layout",
          defaultValue: "overlay",
          configs: {
            options: [
              { label: "Overlay", value: "overlay" },
              { label: "Split", value: "split" },
            ],
          },
        },
        {
          type: "select",
          name: "height",
          label: "Section height",
          defaultValue: "design-default",
          configs: { options: [...MAP_HEIGHTS] },
        },
        {
          type: "select",
          name: "alignment",
          label: "Content alignment",
          helpText: "Applies to the overlay layout.",
          defaultValue: "left",
          configs: { options: [...MAP_ALIGNMENTS] },
        },
      ],
    },
  ],
  presets: {
    address: "",
    height: "design-default",
    alignment: "left",
    children: MAP_CHILD_TYPES.map((type) => ({ type })),
  },
});
