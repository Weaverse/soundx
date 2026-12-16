import { createSchema } from "@weaverse/hydrogen/next";
import { headingLevelInput } from "@/sections/heading-level";

export type HighlightSettings = {
  layout?: "technology-grid" | "benefit-cards" | "principle-cards";
  headingAlignment?: "design-default" | "left" | "center" | "right";
  useContentBlocks?: boolean;
};

export type BenefitMarker = {
  markerType?: "icon" | "text";
  cardLabel?: string;
};

const BENEFIT_PRESETS = [
  {
    icon: "package",
    heading: "Free Shipping",
    subheading: "On orders over $49",
    description:
      "Get fast and reliable delivery on all your electronics purchases with no extra cost.",
  },
  {
    icon: "clock",
    heading: "1-Year Warranty",
    subheading: "Manufacturer guaranteed",
    description:
      "Every device is backed by 12-month warranty for peace of mind.",
  },
  {
    icon: "returns",
    heading: "Easy Returns",
    subheading: "30-day hassle-free returns",
    description:
      "If it doesn't fit your setup, return it within 30 days for a full refund or exchange.",
  },
  {
    icon: "support",
    heading: "24/7 Tech Support",
    subheading: "Expert help anytime",
    description:
      "Our team of experts is available 24/7 to help you troubleshoot or set up your gear.",
  },
];

const DEFAULT_BENEFIT = BENEFIT_PRESETS[0];

type BenefitField = "heading" | "subheading" | "description";

const BENEFIT_FIELDS = [
  { name: "heading", label: "Heading", defaultValue: "", type: "text" },
  { name: "subheading", label: "Subheading", defaultValue: "", type: "text" },
  {
    name: "description",
    label: "Description",
    defaultValue: "",
    type: "textarea",
  },
] as const;

function benefitFieldName(icon: string, field: BenefitField) {
  return `${icon}${field.charAt(0).toUpperCase()}${field.slice(1)}`;
}

export function resolveBenefitCopy(
  icon: string,
  field: BenefitField,
  original: string | undefined,
  settings: Record<string, unknown>,
) {
  let preset = BENEFIT_PRESETS.find((entry) => entry.icon === icon);
  if (!preset || icon === "package") return original ?? preset?.[field];
  let value = settings[benefitFieldName(icon, field)];
  if (typeof value === "string" && value !== preset[field]) return value;
  if (original !== undefined && original !== DEFAULT_BENEFIT[field])
    return original;
  return preset[field];
}

export const TECHNOLOGY_DESCRIPTIONS = {
  "dolby-vision": {
    field: "dolbyVisionDescription",
    copy: "Enjoy Dolby Vision content from a compatible source device and TV. Dolby Vision is a stunning HDR imaging technology that brings extraordinary color, contrast, and brightness to the screen.",
  },
  "hdr10-plus": {
    field: "hdr10PlusDescription",
    copy: "HDR10+ adjusts brightness and contrast scene by scene for compatible HDR content and displays.",
  },
  heos: {
    field: "heosDescription",
    copy: "HEOS Built-in lets you stream music and play it across multiple rooms with compatible devices.",
  },
  "8k": {
    field: "eightKDescription",
    copy: "8K offers four times the pixel count of 4K for finer detail with compatible content and displays.",
  },
} as const;

const TECHNOLOGY_PRESET_ORDER = [
  "dolby-vision",
  "hdr10-plus",
  "heos",
  "8k",
  "8k",
  "heos",
  "hdr10-plus",
  "dolby-vision",
] as const;

const HEADING = "Our technologies";
const LABEL = "Why Choose Us";
const DESIGN_DEFAULT = "design-default";

export const HIGHLIGHT_CONTENT_TYPES = {
  heading: "highlight--heading",
  label: "highlight--label",
} as const;

export const schema = createSchema({
  type: "highlight",
  title: "Highlight",
  childTypes: [
    HIGHLIGHT_CONTENT_TYPES.heading,
    HIGHLIGHT_CONTENT_TYPES.label,
    "highlight-technology",
    "highlight-benefit",
  ],
  settings: [
    {
      group: "Layout",
      inputs: [
        {
          type: "select",
          name: "layout",
          label: "Layout",
          defaultValue: "technology-grid",
          configs: {
            options: [
              {
                label: "Technology grid (Scenario 1)",
                value: "technology-grid",
              },
              { label: "Benefit cards (Scenario 2)", value: "benefit-cards" },
              { label: "Principle cards", value: "principle-cards" },
            ],
          },
        },
      ],
    },
    {
      group: "Heading",
      inputs: [
        {
          type: "select",
          name: "headingAlignment",
          label: "Heading alignment",
          defaultValue: DESIGN_DEFAULT,
          configs: {
            options: [
              { label: "Design default", value: DESIGN_DEFAULT },
              { label: "Left", value: "left" },
              { label: "Center", value: "center" },
              { label: "Right", value: "right" },
            ],
          },
        },
      ],
    },
    {
      group: "Content",
      inputs: [
        {
          type: "switch",
          name: "useContentBlocks",
          label: "Use content blocks",
          defaultValue: false,
        },
        {
          type: "text",
          name: "eyebrow",
          label: "Label above heading",
          defaultValue: LABEL,
          condition: (data: HighlightSettings) =>
            data.useContentBlocks !== true && data.layout === "benefit-cards",
        },
        {
          type: "text",
          name: "heading",
          label: "Heading",
          defaultValue: HEADING,
          condition: (data: HighlightSettings) =>
            data.useContentBlocks !== true,
        },
        {
          ...headingLevelInput(),
          condition: (data: HighlightSettings) =>
            data.useContentBlocks !== true,
        },
      ],
    },
  ],
  presets: {
    layout: "technology-grid",
    useContentBlocks: true,
    children: [
      {
        type: HIGHLIGHT_CONTENT_TYPES.heading,
        heading: HEADING,
        headingLevel: DESIGN_DEFAULT,
      },
      { type: HIGHLIGHT_CONTENT_TYPES.label, eyebrow: LABEL },
      ...TECHNOLOGY_PRESET_ORDER.map((logo) => ({
        type: "highlight-technology",
        logo,
        [TECHNOLOGY_DESCRIPTIONS[logo].field]:
          TECHNOLOGY_DESCRIPTIONS[logo].copy,
      })),
      ...BENEFIT_PRESETS.map((benefit) => ({
        type: "highlight-benefit",
        ...benefit,
      })),
    ],
  },
});

export const highlightHeadingSchema = createSchema({
  type: HIGHLIGHT_CONTENT_TYPES.heading,
  title: "Heading",
  limit: 1,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "heading",
          label: "Heading",
          defaultValue: HEADING,
        },
        headingLevelInput(),
      ],
    },
  ],
  presets: { heading: HEADING, headingLevel: DESIGN_DEFAULT },
});

export const highlightLabelSchema = createSchema({
  type: HIGHLIGHT_CONTENT_TYPES.label,
  title: "Label above heading",
  limit: 1,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "eyebrow",
          label: "Label above heading",
          defaultValue: LABEL,
        },
      ],
    },
  ],
  presets: { eyebrow: LABEL },
});

export const highlightTechnologySchema = createSchema({
  type: "highlight-technology",
  title: "Technology",
  limit: 8,
  settings: [
    {
      group: "Logo",
      inputs: [
        {
          type: "select",
          name: "logo",
          label: "Technology logo",
          defaultValue: "dolby-vision",
          configs: {
            options: [
              { label: "Dolby Vision", value: "dolby-vision" },
              { label: "HDR10+", value: "hdr10-plus" },
              { label: "HEOS", value: "heos" },
              { label: "8K", value: "8k" },
              { label: "Custom", value: "custom" },
            ],
          },
        },
        {
          type: "image",
          name: "customLogo",
          label: "Custom logo",
          defaultValue: { url: "" },
          condition: (data: { logo?: string }) => data.logo === "custom",
        },
        {
          type: "text",
          name: "altText",
          label: "Custom logo alternative text",
          defaultValue: "",
          condition: (data: { logo?: string }) => data.logo === "custom",
        },
      ],
    },
    {
      group: "Content",
      inputs: [
        {
          type: "textarea",
          name: "description",
          label: "Description on hover",
          // The SDK skips null defaults so saved empty descriptions stay distinct.
          defaultValue: null,
          condition: (data: { logo?: string }) => data.logo === "custom",
        },
        ...Object.entries(TECHNOLOGY_DESCRIPTIONS).map(([logo, preset]) => ({
          type: "textarea" as const,
          name: preset.field,
          label: "Description on hover",
          defaultValue: preset.copy,
          condition: (data: { logo?: string }) => data.logo === logo,
        })),
      ],
    },
  ],
  presets: { logo: "dolby-vision" },
});

export const highlightBenefitSchema = createSchema({
  type: "highlight-benefit",
  title: "Benefit",
  limit: 4,
  settings: [
    {
      group: "Marker",
      inputs: [
        {
          type: "select",
          name: "markerType",
          label: "Marker type",
          defaultValue: "icon",
          configs: {
            options: [
              { label: "Icon", value: "icon" },
              { label: "Text", value: "text" },
            ],
          },
        },
        {
          type: "text",
          name: "cardLabel",
          label: "Card label",
          defaultValue: "",
          condition: (data: BenefitMarker) => data?.markerType === "text",
        },
        {
          type: "select",
          name: "icon",
          label: "Icon",
          defaultValue: DEFAULT_BENEFIT.icon,
          condition: (data: BenefitMarker) => data?.markerType !== "text",
          configs: {
            options: [
              { label: "Package — Free Shipping", value: "package" },
              { label: "Package — Easy Returns", value: "returns" },
              { label: "Clock", value: "clock" },
              { label: "Support", value: "support" },
              { label: "Custom", value: "custom" },
            ],
          },
        },
        {
          type: "image",
          name: "customIcon",
          label: "Custom icon",
          defaultValue: { url: "" },
          condition: (data: BenefitMarker & { icon?: string }) =>
            data?.markerType !== "text" && data?.icon === "custom",
        },
      ],
    },
    {
      group: "Content",
      inputs: [
        ...BENEFIT_FIELDS.map((field) => ({
          ...field,
          defaultValue: DEFAULT_BENEFIT[field.name],
          condition: (data: { icon?: string }) =>
            !data.icon || data.icon === "package" || data.icon === "custom",
        })),
        ...BENEFIT_PRESETS.slice(1).flatMap((preset) =>
          BENEFIT_FIELDS.map((field) => ({
            ...field,
            name: benefitFieldName(preset.icon, field.name),
            defaultValue: preset[field.name],
            condition: (data: { icon?: string }) => data.icon === preset.icon,
          })),
        ),
      ],
    },
  ],
  presets: DEFAULT_BENEFIT,
});
