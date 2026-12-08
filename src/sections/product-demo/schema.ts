import { createSchema } from "@weaverse/hydrogen/next";
import { headingLevelInput } from "@/sections/heading-level";
import { SECTION_LAYOUT_INPUTS } from "@/sections/section-layout";

export const DEMO_SPEC_KEYS = [
  { value: "playtime", label: "Playtime" },
  { value: "driver_size", label: "Driver size" },
  { value: "microphone_count", label: "Microphone count" },
  { value: "weight", label: "Weight" },
];

export const DEMO_HEADINGS = {
  features: "Inside the Design",
  lifestyle: "Designed for Every Moment",
};

export const DEMO_CONTENT_POSITIONS = {
  vertical: ["top", "center", "bottom"],
  horizontal: ["left", "center", "right"],
};

export const DEMO_DEFAULT_CONTENT_POSITION = "bottom left";
export const DEMO_DEFAULT_OVERLAY_OPACITY = 16;

function radiusInputs() {
  return [
    {
      type: "switch" as const,
      name: "enableRadius",
      label: "Enable radius",
      defaultValue: true,
    },
    {
      type: "range" as const,
      name: "cornerRadius",
      label: "Corner radius",
      defaultValue: 0,
      helpText: "Set to 0 to use the theme radius.",
      configs: { min: 0, max: 40, step: 1, unit: "px" },
      condition: (data: { enableRadius?: boolean }) =>
        data.enableRadius !== false,
    },
  ];
}

function headingSettings() {
  return [
    {
      group: "Content",
      inputs: [
        {
          type: "text" as const,
          name: "heading",
          label: "Heading",
          defaultValue: "",
          helpText: "Leave blank to use the product’s Shopify Story heading.",
        },
        headingLevelInput(),
      ],
    },
  ];
}

export const DEMO_HERO_SCHEMA = createSchema({
  type: "product-demo--hero",
  title: "Hero",
  limit: 1,
  settings: [{ group: "Content", inputs: [headingLevelInput()] }],
});

export const DEMO_ROW_SCHEMA = createSchema({
  type: "product-demo--editorial-row",
  title: "Editorial Row",
  limit: 2,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "select",
          name: "slot",
          label: "Product data slot",
          defaultValue: "row1",
          configs: {
            options: [
              { value: "row1", label: "Editorial row 1" },
              { value: "row2", label: "Editorial row 2" },
            ],
          },
        },
        headingLevelInput(),
      ],
    },
    {
      group: "Layout",
      inputs: [
        {
          type: "select",
          name: "imageOrder",
          label: "Image order",
          defaultValue: "first",
          configs: {
            options: [
              { value: "first", label: "Before text (left / above)" },
              { value: "last", label: "After text (right / below)" },
            ],
          },
        },
      ],
    },
  ],
});

export const DEMO_SPEC_ITEM_SCHEMA = createSchema({
  type: "product-demo--spec-item",
  title: "Spec Item",
  limit: 4,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "select",
          name: "specKey",
          label: "Specification",
          defaultValue: "playtime",
          configs: { options: DEMO_SPEC_KEYS },
        },
        {
          type: "text",
          name: "label",
          label: "Label",
          defaultValue: "",
          helpText:
            "Leave blank to use the Shopify label or specification name.",
        },
      ],
    },
  ],
});

export const DEMO_SPECS_STRIP_SCHEMA = createSchema({
  type: "product-demo--specs-strip",
  title: "Specs Strip",
  limit: 1,
  settings: [
    {
      group: "Appearance",
      inputs: [
        {
          type: "color",
          name: "backgroundColor",
          label: "Background color",
          defaultValue: "",
          helpText: "Leave blank to use the theme Background color.",
        },
      ],
    },
  ],
  childTypes: [DEMO_SPEC_ITEM_SCHEMA.type],
  presets: {
    children: DEMO_SPEC_KEYS.map(({ value }) => ({
      type: DEMO_SPEC_ITEM_SCHEMA.type,
      specKey: value,
    })),
  },
});

export const DEMO_FEATURES_SCHEMA = createSchema({
  type: "product-demo--features",
  title: "Feature Breakdown",
  limit: 1,
  settings: [
    ...headingSettings(),
    { group: "Appearance", inputs: radiusInputs() },
  ],
});

export const DEMO_LIFESTYLE_SCHEMA = createSchema({
  type: "product-demo--lifestyle",
  title: "Lifestyle Banner",
  limit: 1,
  settings: [
    ...headingSettings(),
    {
      group: "Layout",
      inputs: [
        {
          type: "position",
          name: "contentPosition",
          label: "Content position",
          defaultValue: DEMO_DEFAULT_CONTENT_POSITION,
        },
      ],
    },
    {
      group: "Appearance",
      inputs: [
        ...radiusInputs(),
        {
          type: "range",
          name: "overlayOpacity",
          label: "Overlay opacity",
          defaultValue: DEMO_DEFAULT_OVERLAY_OPACITY,
          configs: { min: 0, max: 100, step: 1, unit: "%" },
        },
        {
          type: "color",
          name: "textColor",
          label: "Text color",
          defaultValue: "",
          helpText: "Leave blank to use the theme Text inverse color.",
        },
      ],
    },
  ],
});

export const PRODUCT_DEMO_SCHEMA = createSchema({
  type: "product-demo",
  title: "Product Description & Demo",
  limit: 1,
  enabled: ({ page, group }) => page.type === "PRODUCT" && group === "body",
  settings: [
    {
      group: "Layout",
      inputs: SECTION_LAYOUT_INPUTS.filter(
        ({ name }) => name === "verticalPadding",
      ),
    },
  ],
  childTypes: [
    DEMO_HERO_SCHEMA.type,
    DEMO_ROW_SCHEMA.type,
    DEMO_SPECS_STRIP_SCHEMA.type,
    DEMO_FEATURES_SCHEMA.type,
    DEMO_LIFESTYLE_SCHEMA.type,
  ],
  presets: {
    children: [
      { type: DEMO_HERO_SCHEMA.type },
      { type: DEMO_ROW_SCHEMA.type, slot: "row1", imageOrder: "first" },
      { type: DEMO_ROW_SCHEMA.type, slot: "row2", imageOrder: "last" },
      {
        type: DEMO_SPECS_STRIP_SCHEMA.type,
        ...DEMO_SPECS_STRIP_SCHEMA.presets,
      },
      { type: DEMO_FEATURES_SCHEMA.type },
      { type: DEMO_LIFESTYLE_SCHEMA.type },
    ],
  },
});

export const PRODUCT_DEMO_SCHEMAS = [
  PRODUCT_DEMO_SCHEMA,
  DEMO_HERO_SCHEMA,
  DEMO_ROW_SCHEMA,
  DEMO_SPECS_STRIP_SCHEMA,
  DEMO_SPEC_ITEM_SCHEMA,
  DEMO_FEATURES_SCHEMA,
  DEMO_LIFESTYLE_SCHEMA,
];
