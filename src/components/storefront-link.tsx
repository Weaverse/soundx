"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useMarketParams } from "@/components/market/market-provider";
import { withStorefrontLocale } from "@/lib/storefront/locale-href";

export default function StorefrontLink({
  href,
  ...props
}: ComponentProps<typeof NextLink>) {
  let params = useMarketParams();
  return (
    <NextLink
      {...props}
      href={
        typeof href === "string" ? withStorefrontLocale(href, params) : href
      }
    />
  );
}
