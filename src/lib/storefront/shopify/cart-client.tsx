"use client";

import { createCartComponents } from "@shopify/hydrogen/react";
import type { CART_HANDLERS } from "./cart";

export const { CartProvider, useCart, useCartForm } =
  createCartComponents<typeof CART_HANDLERS>();
