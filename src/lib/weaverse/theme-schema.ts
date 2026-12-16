import type { WeaverseNextThemeSchema } from "@weaverse/hydrogen/next";

import { STATIC_CONTENT } from "@/lib/i18n/static-content";

import { announcementBarSettings } from "./settings/announcement-bar";
import { buttonSettings } from "./settings/button";
import { cartSettings } from "./settings/cart";
import { colorSettings } from "./settings/colors";
import { footerSettings } from "./settings/footer";
import { headerSettings } from "./settings/header";
import { layoutSettings } from "./settings/layout";
import { searchResultsSettings, searchSettings } from "./settings/search";
import { typographySettings } from "./settings/typography";
export const themeSchema: WeaverseNextThemeSchema = {
  info: {
    name: "SoundX",
    version: "1.0.0",
  },
  i18n: { staticContent: STATIC_CONTENT },
  settings: [
    announcementBarSettings,
    headerSettings,
    searchSettings,
    searchResultsSettings,
    cartSettings,
    footerSettings,
    layoutSettings,
    colorSettings,
    typographySettings,
    buttonSettings,
  ],
};
