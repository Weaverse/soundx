import { createSchema, type InspectorGroup } from "@weaverse/hydrogen/next";
import { headingLevelInput } from "@/sections/heading-level";

export const PRODUCT_SLIDER_TYPES = {
  root: "product-slider",
  banner: "product-slider--banner",
  eyebrow: "product-slider--banner-eyebrow",
  heading: "product-slider--banner-heading",
  product: "product-slider--product",
};

export const PRODUCT_SLIDER_DEFAULTS = {
  image: { url: "/sections/image-with-text/terrace-speaker.png" },
  textColor: "#FFFFFF",
  overlay: 20,
  reviewCountColor: "#000000",
  availabilityColor: "#1B73E8",
};

export const PRODUCT_SLIDER_CAROUSEL_DEFAULTS = {
  heading: "Time limited sale",
  viewAllLabel: "View all products",
  bannerHeading: "Autumn season sale upto 50%",
  bannerDescription: "The latest styles at the best prices.",
  shopLabel: "Shop Collection",
  backgroundColor: "",
  gradientOverlay: 45,
  showBadges: true,
};

function isCarousel(data: { layout?: string }) {
  return data.layout === "carousel";
}

export function sliderCollectionHandle(
  collection?: { handle?: unknown } | null,
) {
  let handle = collection?.handle;
  return typeof handle === "string" ? handle.trim() : "";
}

const BANNER_CONTENT = [
  { type: PRODUCT_SLIDER_TYPES.eyebrow, text: "NEW ARRIVALS" },
  { type: PRODUCT_SLIDER_TYPES.heading, text: "Speakers" },
];

export function collectionShowcaseSettings(
  condition?: typeof isCarousel,
): InspectorGroup[] {
  return [
    {
      group: "Content",
      inputs: (
        [
          {
            type: "collection",
            name: "collection",
            label: "Collection",
            defaultValue: null,
            shouldRevalidate: true,
          },
          {
            type: "text",
            name: "heading",
            label: "Heading",
            defaultValue: PRODUCT_SLIDER_CAROUSEL_DEFAULTS.heading,
          },
          headingLevelInput(),
          {
            type: "text",
            name: "viewAllLabel",
            label: "View all label",
            defaultValue: PRODUCT_SLIDER_CAROUSEL_DEFAULTS.viewAllLabel,
          },
          {
            type: "url",
            name: "viewAllUrl",
            label: "View all URL",
            defaultValue: "",
          },
        ] satisfies InspectorGroup["inputs"]
      ).map((input) => (condition ? { ...input, condition } : input)),
    },
    {
      group: "Product cards",
      inputs: [
        headingLevelInput("productHeadingLevel", "Product title heading level"),
        {
          type: "switch",
          name: "showBadges",
          label: "Show badges",
          defaultValue: PRODUCT_SLIDER_CAROUSEL_DEFAULTS.showBadges,
          condition,
        },
        {
          type: "color",
          name: "reviewCountColor",
          label: "Review count color",
          defaultValue: PRODUCT_SLIDER_DEFAULTS.reviewCountColor,
        },
        {
          type: "color",
          name: "availabilityColor",
          label: "Availability text color",
          defaultValue: PRODUCT_SLIDER_DEFAULTS.availabilityColor,
        },
      ],
    },
  ];
}

export const schema = createSchema({
  type: PRODUCT_SLIDER_TYPES.root,
  title: "Product Slider",
  childTypes: [PRODUCT_SLIDER_TYPES.banner, PRODUCT_SLIDER_TYPES.product],
  settings: collectionShowcaseSettings(isCarousel),
  presets: {
    children: [
      { type: PRODUCT_SLIDER_TYPES.banner, children: BANNER_CONTENT },
      { type: PRODUCT_SLIDER_TYPES.product, product: null },
    ],
  },
});

export function collectionShowcaseBannerSettings(
  legacy = false,
): InspectorGroup[] {
  return [
    {
      group: legacy ? "Carousel content" : "Content",
      inputs: [
        {
          type: "text",
          name: "bannerHeading",
          label: "Heading",
          defaultValue: PRODUCT_SLIDER_CAROUSEL_DEFAULTS.bannerHeading,
        },
        headingLevelInput("bannerHeadingLevel"),
        {
          type: "textarea",
          name: "bannerDescription",
          label: "Description",
          defaultValue: PRODUCT_SLIDER_CAROUSEL_DEFAULTS.bannerDescription,
        },
        {
          type: "text",
          name: "shopLabel",
          label: "Shop Collection label",
          defaultValue: PRODUCT_SLIDER_CAROUSEL_DEFAULTS.shopLabel,
        },
        {
          type: "url",
          name: "shopUrl",
          label: "Shop Collection URL",
          defaultValue: "",
        },
      ],
    },
    {
      group: "Appearance",
      inputs: [
        {
          type: "color",
          name: "backgroundColor",
          label: legacy ? "Carousel background color" : "Background color",
          defaultValue: PRODUCT_SLIDER_CAROUSEL_DEFAULTS.backgroundColor,
        },
        {
          type: "image",
          name: "image",
          label: "Image",
          helpText: legacy
            ? "Optional in Carousel. Pager has a default image."
            : "Optional. Leave the image and background color empty to use the default gradient.",
          defaultValue: undefined,
        },
        {
          type: "text",
          name: "altText",
          label: "Image alternative text",
          defaultValue: "",
        },
        {
          type: "color",
          name: "textColor",
          label: "Banner text color",
          helpText: legacy
            ? "Defaults to white in Pager and Text inverse in Carousel."
            : "Defaults to the theme’s Text inverse color.",
          defaultValue: undefined,
        },
        {
          type: "range",
          name: "overlay",
          label: "Overlay opacity",
          helpText: legacy
            ? "Defaults to 20% for Pager, 45% over the Carousel gradient, and 0% over a custom Carousel background."
            : "Defaults to 45% over the gradient and 0% over a custom background.",
          defaultValue: undefined,
          configs: { min: 0, max: 100, step: 1, unit: "%" },
        },
      ],
    },
  ];
}

export const productSliderBannerSchema = createSchema({
  type: PRODUCT_SLIDER_TYPES.banner,
  title: "Banner",
  limit: 1,
  childTypes: BANNER_CONTENT.map(({ type }) => type),
  settings: collectionShowcaseBannerSettings(true),
  presets: { children: BANNER_CONTENT },
});

export const productSliderEyebrowSchema = createSchema({
  type: PRODUCT_SLIDER_TYPES.eyebrow,
  title: "Eyebrow",
  limit: 1,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "text",
          label: "Eyebrow",
          defaultValue: BANNER_CONTENT[0].text,
        },
      ],
    },
  ],
});

export const productSliderHeadingSchema = createSchema({
  type: PRODUCT_SLIDER_TYPES.heading,
  title: "Heading",
  limit: 1,
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "text",
          label: "Heading",
          defaultValue: BANNER_CONTENT[1].text,
        },
        headingLevelInput(),
      ],
    },
  ],
});

export const productSliderProductSchema = createSchema({
  type: PRODUCT_SLIDER_TYPES.product,
  title: "Product",
  limit: 20,
  settings: [
    {
      group: "Product",
      inputs: [
        {
          type: "product",
          name: "product",
          label: "Product",
          defaultValue: null,
          shouldRevalidate: true,
        },
      ],
    },
  ],
});
