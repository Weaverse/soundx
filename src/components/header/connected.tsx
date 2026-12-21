"use client";

import { useThemeSettings, useTranslation } from "@weaverse/hydrogen/next";
import type { ComponentProps } from "react";

import { MarketPicker } from "@/components/market/market-picker";
import { useMarket } from "@/components/market/market-provider";
import { parsePopularKeywords } from "@/lib/storefront/search";
import { useOptionalCart } from "@/lib/storefront/shopify/cart-client";
import { useNavigation } from "@/lib/storefront/use-navigation";

import type { CategoryMenuBanner } from "./category-menu";
import Header from "./index";
import type { HeaderLogo } from "./types";

type HeaderSettings = {
  headerMenuHandle?: string;
  searchPopularKeywords?: string;
  headerCategoryMenuItem?: string;
  headerCategoryBannerImage?: {
    url: string;
    altText?: string;
  };
  headerCategoryBannerImageAlt?: string;
  headerCategoryBannerEyebrow?: string;
  headerCategoryBannerTitle?: string;
  headerCategoryBannerLink?: string;
  headerBrandMenuItem?: string;
  headerHelpMenuItem?: string;
  headerLogo?: HeaderLogo;
  headerShowCountrySelector?: boolean;
  headerShowContactInformation?: boolean;
  headerContactHeading?: string;
  headerPhoneNumber?: string;
  headerPhoneLabel?: string;
  headerEmailAddress?: string;
  headerMenuTitle?: string;
  headerMenuCloseLabel?: string;
  headerMenuBackLabel?: string;
  headerHomeLabel?: string;
  headerMenuExpandLabel?: string;
  headerMenuCollapseLabel?: string;
};

type ConnectedHeaderProps = Omit<
  ComponentProps<typeof Header>,
  | "logo"
  | "mobileMenuLabels"
  | "contact"
  | "categoryMenuItemId"
  | "categoryBanner"
  | "brandMenuItemId"
  | "helpMenuItemId"
  | "brands"
  | "searchKeywords"
  | "searchLabel"
  | "localeControl"
> & { menuHandle: string };

export default function ConnectedHeader({
  menuHandle,
  ...props
}: ConnectedHeaderProps) {
  let { t } = useTranslation();
  let settings = useThemeSettings<HeaderSettings>();
  let cartQuantity = useOptionalCart((state) => state.data.totalQuantity);
  let market = useMarket();
  let handle = settings.headerMenuHandle?.trim() || "main-menu";
  let menu = useNavigation(handle, menuHandle, props.menu);

  function findMenuItem(selector?: string) {
    return menu.find((item) => item.id === selector || item.title === selector);
  }

  let categoryMenuItem = findMenuItem(
    settings.headerCategoryMenuItem?.trim() ?? "Shop by Category",
  );

  let brandMenuItem = findMenuItem(
    settings.headerBrandMenuItem?.trim() ?? "Shop by Brand",
  );
  let helpMenuItem = findMenuItem(
    settings.headerHelpMenuItem?.trim() ?? "Help Center",
  );
  let bannerImage = settings.headerCategoryBannerImage;
  let bannerSrc = bannerImage?.url?.trim();
  let bannerHref = settings.headerCategoryBannerLink?.trim();

  let categoryBanner: CategoryMenuBanner | undefined;

  if (bannerSrc) {
    categoryBanner = {
      image: {
        src: bannerSrc,
        alt:
          settings.headerCategoryBannerImageAlt?.trim() ??
          bannerImage?.altText ??
          "",
      },
      href: bannerHref || undefined,
      eyebrow: settings.headerCategoryBannerEyebrow,
      title: settings.headerCategoryBannerTitle,
    };
  }
  return (
    <Header
      {...props}
      cartQuantity={cartQuantity ?? props.cartQuantity}
      menu={menu}
      searchLabel={t("search.title")}
      searchKeywords={parsePopularKeywords(settings.searchPopularKeywords)}
      categoryMenuItemId={categoryMenuItem?.id}
      categoryBanner={categoryBanner}
      brandMenuItemId={brandMenuItem?.id}
      helpMenuItemId={helpMenuItem?.id}
      brands={brandMenuItem?.children}
      logo={settings.headerLogo}
      localeControl={
        market && settings.headerShowCountrySelector !== false ? (
          <MarketPicker appearance="header" />
        ) : undefined
      }
      mobileMenuLabels={{
        title: settings.headerMenuTitle ?? "Menu",
        close: settings.headerMenuCloseLabel ?? "Close menu",
        back: settings.headerMenuBackLabel ?? "Back to menu",
        home: settings.headerHomeLabel ?? "Home",
        expand: settings.headerMenuExpandLabel ?? "Expand",
        collapse: settings.headerMenuCollapseLabel ?? "Collapse",
      }}
      contact={
        settings.headerShowContactInformation === false
          ? undefined
          : {
              heading: settings.headerContactHeading,
              phoneNumber: settings.headerPhoneNumber,
              phoneLabel: settings.headerPhoneLabel,
              emailAddress: settings.headerEmailAddress,
            }
      }
    />
  );
}
