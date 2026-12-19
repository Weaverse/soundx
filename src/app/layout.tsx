import { WeaverseNextStudioConnect } from "@weaverse/hydrogen/next";
import type { Metadata } from "next";
import { io } from "next/cache";
import localFont from "next/font/local";
import { headers } from "next/headers";
import Image from "next/image";
import Script from "next/script";

import { cn } from "@/lib/cn";

import "./globals.css";
import "./cart/main-cart.css";
import { Suspense } from "react";
import ConnectedAnnouncementBar from "@/components/announcement-bar/connected";
import { CartDrawer } from "@/components/cart/cart-drawer";
import ConnectedFooter from "@/components/footer/connected";
import ConnectedHeader from "@/components/header/connected";
import { MarketProvider } from "@/components/market/market-provider";
import { selectedMarketParams } from "@/lib/storefront/market-selection";
import { readCart } from "@/lib/storefront/shopify/cart";
import { CartProvider } from "@/lib/storefront/shopify/cart-client";
import {
  marketSnapshot,
  readCachedStorefrontLocalization,
  readStorefrontLocale,
} from "@/lib/storefront/shopify/localization";
import { readShopifyNavigationOrEmpty } from "@/lib/storefront/shopify/navigation";
import { tryParseUrl } from "@/lib/url";
import { WeaverseRoot } from "@/lib/weaverse/root";
import { loadWeaverseThemeSettings } from "@/lib/weaverse/server";
import {
  isStudioCanvasPath,
  STUDIO_PATH_HEADER,
  STUDIO_QUERY_HEADER,
  studioRequestParams,
} from "@/lib/weaverse/studio-params";

const INTER_FONT = localFont({
  src: "./fonts/inter-variable.ttf",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
});

const OPEN_SANS_FONT = localFont({
  src: "./fonts/open-sans-variable.ttf",
  weight: "300 800",
  style: "normal",
  variable: "--font-open-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SoundX",
  description: "SoundX is an electronics and tech storefront.",
};
async function ThemeLayout({ children }: { children: React.ReactNode }) {
  // CI may have no theme env, so its loader can return before headers().
  // Explicitly defer time-dependent layout output beyond the static shell.
  await io();
  // The proxy forwards canvas identity for the initial theme read.
  let request = await headers();
  let pathname = request.get(STUDIO_PATH_HEADER);
  let query = request.get(STUDIO_QUERY_HEADER);
  let requestUrl = tryParseUrl(request.get("x-storefront-url") ?? "");
  let marketParams = selectedMarketParams(
    requestUrl?.searchParams ?? new URLSearchParams(),
  );
  let cartRead =
    pathname === "/account" && query
      ? Promise.resolve(null)
      : readStorefrontLocale(marketParams)
          .then((locale) => readCart(new Headers(request), locale))
          .catch(() => undefined);
  let themeData = await loadWeaverseThemeSettings(
    query && pathname && isStudioCanvasPath(pathname)
      ? {
          type: "CUSTOM",
          pathname,
          handle: pathname === "/search" ? undefined : pathname.slice(1),
          searchParams: studioRequestParams(new URLSearchParams(query)),
        }
      : { type: "INDEX", pathname: "/" },
  );

  let configuredHandle = themeData?.theme?.headerMenuHandle;

  let menuHandle =
    typeof configuredHandle === "string" && configuredHandle.trim()
      ? configuredHandle.trim()
      : "main-menu";

  let configuredFooterHandle = themeData?.theme?.footerMenuHandle;
  let configuredLegalHandle = themeData?.theme?.footerLegalMenuHandle;
  let footerHandle =
    typeof configuredFooterHandle === "string" && configuredFooterHandle.trim()
      ? configuredFooterHandle.trim()
      : "footer-navigation";
  let legalHandle =
    typeof configuredLegalHandle === "string" && configuredLegalHandle.trim()
      ? configuredLegalHandle.trim()
      : "footer-legal";

  let [menu, footerMenu, legalMenu, cart, market] = await Promise.all([
    readShopifyNavigationOrEmpty(menuHandle),
    readShopifyNavigationOrEmpty(footerHandle),
    readShopifyNavigationOrEmpty(legalHandle),
    cartRead,
    readCachedStorefrontLocalization()
      .then((localization) => marketSnapshot(localization, marketParams))
      .catch(() => null),
  ]);

  let content = (
    <WeaverseRoot
      theme={themeData?.theme}
      merchantOverrides={themeData?.merchantOverrides}
    >
      <CartProvider initialData={cart === undefined ? undefined : { cart }}>
        <ConnectedAnnouncementBar />

        <ConnectedHeader
          menu={menu}
          menuHandle={menuHandle}
          homeHref="/"
          accountHref="/account"
          cartHref="/cart"
          searchHref="/search"
          cartQuantity={0}
          navigationLabel="Main navigation"
          menuLabel="Open menu"
          accountLabel="Account"
          cartLabel="Cart"
        />
        <div className="flex-1">{children}</div>
        <CartDrawer />

        <ConnectedFooter
          menu={footerMenu}
          menuHandle={footerHandle}
          legalMenuHandle={legalHandle}
          legalMenu={legalMenu}
          homeHref="/"
          copyrightYear={new Date().getFullYear()}
          paymentMethods={[
            { name: "Visa", file: "visa" },
            { name: "PayPal", file: "paypal" },
            { name: "American Express", file: "amex" },
            { name: "Mastercard", file: "mastercard" },
            { name: "JCB", file: "jcb" },
            { name: "Amazon Pay", file: "amazon-pay" },
          ].map((payment) => (
            <Image
              key={payment.file}
              src={`/icons/payments/${payment.file}.svg`}
              alt={payment.name}
              width={38.001}
              height={24.001}
              className="shrink-0"
            />
          ))}
        />
      </CartProvider>
    </WeaverseRoot>
  );
  return (
    <MarketProvider initial={market} initialQuery={marketParams.toString()}>
      {content}
    </MarketProvider>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={cn(
        INTER_FONT.variable,
        OPEN_SANS_FONT.variable,
        "h-full antialiased",
      )}
    >
      <body className="min-h-dvh flex flex-col">
        <Script
          id="shopify-standard-actions"
          src="https://cdn.shopify.com/storefront/standard-actions.js"
          type="module"
          crossOrigin="anonymous"
          strategy="beforeInteractive"
        />
        <noscript>
          <style>{`
            /* Reveal the server-rendered theme shell when the stream cannot run its insertion script. */
            @layer base {
              body > div[hidden]:has(> header[data-soundx-theme-header]) {
                display: contents !important;
              }
            }
          `}</style>
        </noscript>
        <WeaverseNextStudioConnect />
        <Suspense fallback={null}>
          <ThemeLayout>{children}</ThemeLayout>
        </Suspense>
      </body>
    </html>
  );
}
