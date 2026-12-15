import type { WeaverseNextThemeSchemaGroup } from "@weaverse/hydrogen/next";

export const CART_CONTINUE_HREF = "/collections";
export const CART_FREE_SHIPPING_DEFAULT = 200;

export type CartThemeSettings = {
  cartVerticalPadding?: "compact" | "default" | "spacious";
  cartEmptyCopy?: string;
  cartContinueLabel?: string;
  cartContinueLink?: string;
  cartEnableDiscountCode?: boolean;
  cartEnableGiftCard?: boolean;
  cartEnableDeliveryNote?: boolean;
  cartShowPaymentIcons?: boolean;
  cartShowFreeShipping?: boolean;
  cartFreeShippingThreshold?: number;
};

export const cartSettings: WeaverseNextThemeSchemaGroup = {
  group: "Cart",
  inputs: [
    {
      type: "select",
      name: "cartVerticalPadding",
      label: "Vertical padding",
      defaultValue: "default",
      helpText: "Space above and below the panels on desktop.",
      configs: {
        options: [
          { label: "Compact", value: "compact" },
          { label: "Default", value: "default" },
          { label: "Spacious", value: "spacious" },
        ],
      },
    },
    { type: "heading", label: "Cart Items" },
    {
      type: "switch",
      name: "cartShowFreeShipping",
      label: "Show free shipping progress",
      defaultValue: true,
    },
    {
      type: "range",
      name: "cartFreeShippingThreshold",
      label: "Free shipping threshold",
      defaultValue: CART_FREE_SHIPPING_DEFAULT,
      configs: { min: 1, max: 1000, step: 1, unit: "USD" },
      helpText:
        "Cart drawer estimate for USD carts. Shopify calculates shipping at checkout.",
    },
    {
      type: "textarea",
      name: "cartEmptyCopy",
      label: "Empty cart message",
      defaultValue: "",
    },
    {
      type: "text",
      name: "cartContinueLabel",
      label: "Continue shopping label",
      defaultValue: "",
    },
    {
      type: "url",
      name: "cartContinueLink",
      label: "Continue shopping link",
      defaultValue: CART_CONTINUE_HREF,
    },
    { type: "heading", label: "Order Summary" },
    {
      type: "switch",
      name: "cartEnableDiscountCode",
      label: "Enable discount code",
      defaultValue: true,
    },
    {
      type: "switch",
      name: "cartEnableGiftCard",
      label: "Enable gift card",
      defaultValue: false,
    },
    {
      type: "switch",
      name: "cartEnableDeliveryNote",
      label: "Enable delivery note",
      defaultValue: true,
    },
    {
      type: "switch",
      name: "cartShowPaymentIcons",
      label: "Show payment icons",
      defaultValue: true,
    },
  ],
};
