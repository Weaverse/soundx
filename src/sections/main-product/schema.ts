import { createSchema } from "@weaverse/hydrogen/next";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { headingLevelInput } from "@/sections/heading-level";

function block(
  type: string,
  title: string,
  settings?: ReturnType<typeof createSchema>["settings"],
) {
  return createSchema({ type: `mp--${type}`, title, limit: 1, settings });
}

function setting(name: string, label: string, defaultValue: string) {
  return [
    {
      group: "Content",
      inputs: [{ type: "text" as const, name, label, defaultValue }],
    },
  ];
}

export const BREADCRUMB_SCHEMA = block("breadcrumb", "Breadcrumb");
export const GALLERY_SCHEMA = block("gallery", "Gallery");
export const TITLE_SCHEMA = block("title", "Vendor + Product Title", [
  { group: "Content", inputs: [headingLevelInput()] },
]);
export const PRICE_SCHEMA = block("price", "Price");
export const SUMMARY_SCHEMA = block("summary", "Summary");
export const AVAILABILITY_SCHEMA = block("availability", "Availability");
export const SPECIFICATIONS_DEFAULTS = {
  label: STATIC_CONTENT.mainProduct.specifications,
  openByDefault: true,
};
export const SPECIFICATIONS_SCHEMA = block("specifications", "Specifications", [
  {
    group: "Content",
    inputs: [
      {
        type: "text",
        name: "label",
        label: "Accordion label",
        defaultValue: SPECIFICATIONS_DEFAULTS.label,
      },
      {
        type: "switch",
        name: "openByDefault",
        label: "Open by default",
        defaultValue: SPECIFICATIONS_DEFAULTS.openByDefault,
      },
    ],
  },
  {
    group: "Colors",
    inputs: [
      {
        type: "color",
        name: "introTextColor",
        label: "Intro text color",
        defaultValue: "",
      },
    ],
  },
]);
export const DESCRIPTION_SCHEMA = block(
  "description",
  "Description",
  setting("label", "Label", STATIC_CONTENT.mainProduct.description),
);
export const OPTIONS_SCHEMA = block("variant-picker", "Variant Picker");
export const ADD_TO_BAG_SCHEMA = block(
  "add-to-bag",
  "Quantity + Add to Bag",
  setting("label", "Button label", STATIC_CONTENT.mainProduct.addToBag),
);
export const SHOP_PAY_SCHEMA = block("shop-pay", "Shop Pay", [
  {
    group: "Purchase",
    inputs: [
      {
        type: "switch",
        name: "showShopPay",
        label: "Show Shop Pay",
        defaultValue: false,
      },
    ],
  },
]);
export const SHIPPING_SCHEMA = block(
  "shipping-note",
  "Shipping Note",
  setting("note", "Shipping note", ""),
);
export const SIMILAR_PRODUCTS_DEFAULTS = {
  heading: STATIC_CONTENT.mainProduct.similarProducts,
  maximumProducts: 12,
  showBadges: true,
};
export const MINIMUM_SIMILAR_PRODUCTS = 10;
export const SIMILAR_PRODUCTS_SCHEMA = block(
  "similar-products",
  "Similar Products",
  [
    {
      group: "Content",
      inputs: [
        {
          type: "text",
          name: "heading",
          label: "Heading",
          defaultValue: SIMILAR_PRODUCTS_DEFAULTS.heading,
        },
        headingLevelInput(),
        {
          type: "range",
          name: "maximumProducts",
          label: "Maximum products",
          defaultValue: SIMILAR_PRODUCTS_DEFAULTS.maximumProducts,
          configs: {
            min: MINIMUM_SIMILAR_PRODUCTS,
            max: SIMILAR_PRODUCTS_DEFAULTS.maximumProducts,
            step: 1,
          },
        },
        {
          type: "switch",
          name: "showBadges",
          label: "Show badges",
          defaultValue: SIMILAR_PRODUCTS_DEFAULTS.showBadges,
        },
      ],
    },
  ],
);

function childrenOf(schemas: Array<ReturnType<typeof createSchema>>) {
  return {
    childTypes: schemas.map(({ type }) => type),
    presets: {
      children: schemas.map(({ type, presets }) => ({ type, ...presets })),
    },
  };
}

export const INFO_SCHEMA = createSchema({
  type: "mp--info",
  title: "Info",
  limit: 1,
  ...childrenOf([
    TITLE_SCHEMA,
    PRICE_SCHEMA,
    SUMMARY_SCHEMA,
    AVAILABILITY_SCHEMA,
    SPECIFICATIONS_SCHEMA,
    DESCRIPTION_SCHEMA,
  ]),
});

export const PURCHASE_SCHEMA = createSchema({
  type: "mp--purchase",
  title: "Purchase",
  limit: 1,
  ...childrenOf([
    OPTIONS_SCHEMA,
    ADD_TO_BAG_SCHEMA,
    SHOP_PAY_SCHEMA,
    SHIPPING_SCHEMA,
    SIMILAR_PRODUCTS_SCHEMA,
  ]),
});

export const DETAILS_SCHEMA = createSchema({
  type: "mp--details",
  title: "Product Details",
  limit: 1,
  ...childrenOf([INFO_SCHEMA, PURCHASE_SCHEMA]),
});

export const MAIN_PRODUCT_SCHEMA = createSchema({
  type: "main-product",
  title: "Main Product",
  limit: 1,
  enabled: ({ page, group }) => page.type === "PRODUCT" && group === "body",
  ...childrenOf([BREADCRUMB_SCHEMA, GALLERY_SCHEMA, DETAILS_SCHEMA]),
});

export const MAIN_PRODUCT_SCHEMAS = [
  MAIN_PRODUCT_SCHEMA,
  BREADCRUMB_SCHEMA,
  GALLERY_SCHEMA,
  DETAILS_SCHEMA,
  INFO_SCHEMA,
  PURCHASE_SCHEMA,
  TITLE_SCHEMA,
  PRICE_SCHEMA,
  SUMMARY_SCHEMA,
  AVAILABILITY_SCHEMA,
  SPECIFICATIONS_SCHEMA,
  DESCRIPTION_SCHEMA,
  OPTIONS_SCHEMA,
  ADD_TO_BAG_SCHEMA,
  SHOP_PAY_SCHEMA,
  SHIPPING_SCHEMA,
  SIMILAR_PRODUCTS_SCHEMA,
];
