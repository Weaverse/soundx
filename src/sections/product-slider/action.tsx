import { tryParseUrl } from "@/lib/url";
import { SectionAction } from "@/sections/section-action";

function sliderActionHref(value?: string) {
  let href = typeof value === "string" ? value.trim() : "";
  if (!href || /[\s\p{Cc}\\]/u.test(href)) return undefined;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^https?:\/\/[^/?#]/iu.test(href) && tryParseUrl(href)) return href;
  return undefined;
}

export function SliderAction({
  label,
  url,
  textLink = false,
}: {
  label?: string;
  url?: string;
  textLink?: boolean;
}) {
  if (!label?.trim()) return null;
  return (
    <SectionAction
      href={sliderActionHref(url)}
      textLink={textLink}
      editableInactive
      className={
        textLink
          ? "soundx-product-slider-view-all font-sans text-ui-base-medium"
          : "soundx-product-slider-shop"
      }
    >
      {label}
    </SectionAction>
  );
}
