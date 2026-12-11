import type { CartDisplayLine } from "./cart-lines";
import type { OrderSummaryData } from "./order-summary";

export const SAMPLE_CART = {
  lines: [
    {
      id: "sample-headphones",
      title: "Wireless Over-Ear Headphones",
      image: { url: "/sections/comparison/mw65.png" },
      options: [{ name: "Color", value: "Silver" }],
      quantity: 2,
      cost: {
        amountPerQuantity: { amount: "129.00", currencyCode: "USD" },
        compareAtAmountPerQuantity: { amount: "159.00", currencyCode: "USD" },
        totalAmount: { amount: "258.00", currencyCode: "USD" },
      },
    },
    {
      id: "sample-soundbar",
      title: "Compact Soundbar",
      image: { url: "/sections/content-grid/soundbar-dark.png" },
      options: [{ name: "Color", value: "Black" }],
      quantity: 1,
      cost: {
        amountPerQuantity: { amount: "199.00", currencyCode: "USD" },
        compareAtAmountPerQuantity: null,
        totalAmount: { amount: "199.00", currencyCode: "USD" },
      },
    },
  ],
  summary: {
    cost: {
      subtotalAmount: { amount: "457.00", currencyCode: "USD" },
      totalAmount: { amount: "457.00", currencyCode: "USD" },
    },
    discountCodes: [],
    discountApplications: [],
  },
} satisfies { lines: CartDisplayLine[]; summary: OrderSummaryData };
