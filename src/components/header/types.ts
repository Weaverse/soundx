import type { NavigationItem } from "@/lib/storefront/shopify/navigation";

export type HeaderMenuItem = NavigationItem;

export type HeaderLogo = {
  url: string;
  altText?: string;
  width?: number;
  height?: number;
};

export type HeaderProps = {
  menu: HeaderMenuItem[];
  logo?: HeaderLogo;
  homeHref: string;
  accountHref: string;
  cartHref: string;
  cartQuantity: number;
  className?: string;
};
