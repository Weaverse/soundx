import type { WeaverseNextThemeSchemaGroup } from "@weaverse/hydrogen/next";

export const CART_CONTINUE_HREF = "/collections";

export type CartThemeSettings = {
  cartVerticalPadding?: "compact" | "default" | "spacious";
  cartEmptyCopy?: string;
  cartContinueLabel?: string;
  cartContinueLink?: string;
  cartEnableDiscountCode?: boolean;
  cartEnableDeliveryNote?: boolean;
  cartShowPaymentIcons?: boolean;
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
