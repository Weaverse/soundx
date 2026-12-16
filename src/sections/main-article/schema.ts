import { createSchema } from "@weaverse/hydrogen/next";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { SECTION_LAYOUT_INPUTS } from "@/sections/section-layout";

export const ARTICLE_DEFAULTS = {
  eyebrow: "ARTICLE",
  showByline: true,
  overlayOpacity: 10,
  showMeta: true,
  showShare: true,
  backLinkLabel: STATIC_CONTENT.article.back as string,
};

export const schema = createSchema({
  type: "blog-post",
  title: "Main Article",
  limit: 1,
  enabled: ({ group, page }) => group === "body" && page.type === "ARTICLE",
  settings: [
    { group: "Layout", inputs: [...SECTION_LAYOUT_INPUTS] },
    {
      group: "Hero",
      inputs: [
        {
          type: "text",
          name: "eyebrow",
          label: "Eyebrow",
          defaultValue: ARTICLE_DEFAULTS.eyebrow,
        },
        {
          type: "switch",
          name: "showByline",
          label: "Show author and date in hero",
          defaultValue: ARTICLE_DEFAULTS.showByline,
        },
        {
          type: "range",
          name: "overlayOpacity",
          label: "Overlay opacity",
          defaultValue: ARTICLE_DEFAULTS.overlayOpacity,
          configs: { min: 0, max: 60, step: 5, unit: "%" },
        },
      ],
    },
    {
      group: "Article details",
      inputs: [
        {
          type: "switch",
          name: "showMeta",
          label: "Show author and date in summary",
          defaultValue: ARTICLE_DEFAULTS.showMeta,
        },
        {
          type: "switch",
          name: "showShare",
          label: "Show share",
          defaultValue: ARTICLE_DEFAULTS.showShare,
        },
        {
          type: "text",
          name: "backLinkLabel",
          label: "Back to Blog label",
          defaultValue: ARTICLE_DEFAULTS.backLinkLabel,
        },
      ],
    },
  ],
  presets: { ...ARTICLE_DEFAULTS },
});
