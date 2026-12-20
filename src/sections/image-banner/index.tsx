"use client";

import {
  useItemInstance,
  useTranslation,
  type WeaverseImage,
} from "@weaverse/hydrogen/next";
import {
  Children,
  createContext,
  isValidElement,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useId,
  useState,
} from "react";
import { ResponsivePicture } from "@/components/responsive-picture";
import { Button } from "@/components/ui/button";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import { SectionAction } from "@/sections/section-action";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import {
  IMAGE_BANNER_BLOCK_TYPES,
  IMAGE_BANNER_DEFAULTS,
  IMAGE_BANNER_MEDIA,
} from "./schema";
import "./image-banner.css";

const PAGE_GUTTERS =
  "px-page-mobile md:max-[1024px]:px-page-tablet min-[1024px]:px-page-desktop";

const CONTENT_WIDTH_CLASSES = {
  full: "",
  stretch: PAGE_GUTTERS,
  fixed: `mx-auto max-w-page ${PAGE_GUTTERS}`,
};

const VERTICAL_PADDING_CLASSES = {
  none: "py-0",
  small: "py-4 md:max-[1024px]:py-6 min-[1024px]:py-8",
  medium: "py-8 md:max-[1024px]:py-12 min-[1024px]:py-16",
  large: "py-12 md:max-[1024px]:py-24 min-[1024px]:py-32",
};

const CENTERED = createContext(false);
const CENTERED_HEADING = "max-w-full wrap-break-word font-heading";
const SPLIT_HEADING = "m-0 wrap-break-word font-heading";
const EYEBROW = "font-body text-body-semibold";
const DESCRIPTION = "m-0 wrap-break-word font-sans text-ui-base";

type TextBlockProps = WeaverseElementProps & { content?: string };

export function ImageBannerEyebrow({
  content,
  className,
  ref,
  ...rest
}: TextBlockProps & { ref?: Ref<HTMLParagraphElement> }) {
  return content ? (
    <p
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(EYEBROW, className)}
    >
      {content}
    </p>
  ) : null;
}

export function ImageBannerHeading({
  content,
  headingLevel,
  className,
  ref,
  ...rest
}: TextBlockProps & { headingLevel?: string; ref?: Ref<HTMLHeadingElement> }) {
  let centered = useContext(CENTERED);
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    centered ? "text-heading-h3" : "text-heading-h4",
  );
  return content ? (
    <Heading
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        centered ? CENTERED_HEADING : SPLIT_HEADING,
        typography,
        centered && "[font-optical-sizing:none]",
        className,
      )}
    >
      {content}
    </Heading>
  ) : null;
}

export function ImageBannerDescription({
  content,
  className,
  ref,
  ...rest
}: TextBlockProps & { ref?: Ref<HTMLParagraphElement> }) {
  return content ? (
    <p
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(DESCRIPTION, className)}
    >
      {content}
    </p>
  ) : null;
}

type ActionBlockProps = WeaverseElementProps & {
  label?: string;
  url?: string;
  ref?: Ref<HTMLSpanElement>;
};

function ImageBannerAction({
  label,
  url,
  className,
  ref,
  primary,
  ...rest
}: ActionBlockProps & { primary?: boolean }) {
  let studio = useItemInstance()?.weaverse.isDesignMode;
  let text = label?.trim();
  let href = url?.trim();
  if (!text) return null;
  // A labeled CTA without a link keeps its row's legacy spacing on storefront.
  let hidden = !href && !studio;

  return (
    <span
      {...elementAttributes(rest)}
      ref={ref}
      hidden={hidden}
      className={cn(!hidden && "inline-flex max-w-full", className)}
    >
      {!hidden && (
        <SectionAction
          href={href}
          variant={primary ? "secondary" : undefined}
          withBorder={primary ? false : undefined}
          style={{ transitionDuration: "300ms" }}
        >
          {text}
        </SectionAction>
      )}
    </span>
  );
}

export function ImageBannerPrimary(props: ActionBlockProps) {
  return <ImageBannerAction {...props} primary />;
}

export function ImageBannerSecondary(props: ActionBlockProps) {
  return <ImageBannerAction {...props} primary={false} />;
}

function ImageBannerMarquee({ text }: { text: string }) {
  let trackId = useId();
  let { t } = useTranslation();
  function label(
    name: "play" | "pause" | "playDescription" | "pauseDescription",
  ) {
    let key = `scrollingText.${name}`;
    let value = t(key).trim();
    return value && value !== key ? value : STATIC_CONTENT.scrollingText[name];
  }
  let [reducedMotion, setReducedMotion] = useState(false);
  let [manualPlayback, setManualPlayback] = useState<boolean | null>(null);
  let playing = manualPlayback ?? !reducedMotion;

  useEffect(() => {
    let preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    function syncPreference() {
      setReducedMotion(preference.matches);
    }

    syncPreference();
    preference.addEventListener("change", syncPreference);
    return () => preference.removeEventListener("change", syncPreference);
  }, []);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[19px] overflow-hidden py-3 md:bottom-[60px]">
      <span className="sr-only">{text}</span>
      <div
        aria-hidden="true"
        id={trackId}
        data-playing={manualPlayback === null ? undefined : playing}
        className="soundx-image-banner-track -ms-[554.5px] flex w-max whitespace-nowrap font-heading text-[72px]/[1.1] font-semibold [font-optical-sizing:none] md:-ms-[154px] md:text-[96px]/[1.1]"
      >
        {[0, 1].map((copy) => (
          <div
            key={copy}
            className="flex min-w-[calc(100vw+554.5px)] shrink-0 justify-around gap-[1em] pr-[1em] md:min-w-[calc(100vw+154px)]"
          >
            <span>{text}</span>
            <span>{text}</span>
          </div>
        ))}
      </div>
      <Button
        size="sm"
        variant="secondary"
        className="pointer-events-auto absolute end-5 bottom-2 z-10 md:end-8"
        aria-controls={trackId}
        aria-label={
          playing ? label("pauseDescription") : label("playDescription")
        }
        onClick={() => setManualPlayback(!playing)}
      >
        {playing ? label("pause") : label("play")}
      </Button>
    </div>
  );
}

type ImageBannerProps = WeaverseElementProps & {
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
  useContentBlocks?: boolean;
  layout?: "bottom-split" | "centered";
  contentWidth?: "design-default" | keyof typeof CONTENT_WIDTH_CLASSES;
  verticalPadding?: "design-default" | keyof typeof VERTICAL_PADDING_CLASSES;
  image?: WeaverseImage;
  mobileImage?: WeaverseImage;
  imagePosition?: `${"top" | "center" | "bottom"} ${"left" | "center" | "right"}`;
  useDesignOverlay?: boolean;
  overlayOpacity?: number;
  heading?: string;
  headingLevel?: string;
  buttonLabel?: string;
  buttonLink?: string;

  // Bottom split
  description?: string;

  // Centered
  eyebrow?: string;
  scrollingText?: string;
  secondaryButtonLabel?: string;
  secondaryButtonLink?: string;
};

export default function ImageBanner({
  children,
  ref,
  useContentBlocks = false,
  layout,
  contentWidth = "design-default",
  verticalPadding = "design-default",
  image,
  mobileImage,
  imagePosition = IMAGE_BANNER_DEFAULTS.imagePosition,
  useDesignOverlay = IMAGE_BANNER_DEFAULTS.useDesignOverlay,
  overlayOpacity = IMAGE_BANNER_DEFAULTS.overlayOpacity,
  heading,
  headingLevel,
  description,
  buttonLabel,
  buttonLink,
  eyebrow,
  scrollingText,
  secondaryButtonLabel,
  secondaryButtonLink,
  className,
  ...rest
}: ImageBannerProps) {
  let instance = useItemInstance();
  let savedChildren = instance?.getSnapShot().children;
  let centered = layout === "centered";
  let blockMode = useContentBlocks === true;
  let blocks = new Map<string, ReactNode>();
  if (blockMode && !(Array.isArray(savedChildren) && !savedChildren.length)) {
    // ItemInstance references expose the id; each leaf receives its resolved settings.
    Children.forEach(children, (child) => {
      if (!isValidElement<{ id?: string }>(child) || !child.props.id) return;
      let type = instance?.weaverse.itemInstances.get(child.props.id)?.data
        .type;
      if (type && !blocks.has(type)) blocks.set(type, child);
    });
  }
  let manualOverlay = useDesignOverlay === false;
  let contentWidthClass =
    contentWidth === "design-default"
      ? centered
        ? "mx-auto max-w-[1480px] px-5 md:px-8"
        : `mx-auto max-w-[1400px] ${PAGE_GUTTERS}`
      : CONTENT_WIDTH_CLASSES[contentWidth];
  let defaultMedia = IMAGE_BANNER_MEDIA[centered ? "centered" : "bottom-split"];
  let hasAuthoredImage = Boolean(image?.url || mobileImage?.url);
  let backgroundImage = image?.url
    ? image
    : mobileImage?.url
      ? mobileImage
      : defaultMedia.desktop;
  let responsiveImage = hasAuthoredImage ? mobileImage : defaultMedia.mobile;
  let label = buttonLabel?.trim();
  let href = buttonLink?.trim();
  let secondaryLabel = secondaryButtonLabel?.trim();
  let secondaryHref = secondaryButtonLink?.trim();
  let marqueeText = scrollingText?.trim();
  let primaryCTA = blockMode
    ? blocks.get(IMAGE_BANNER_BLOCK_TYPES.primary)
    : label && (
        <SectionAction
          href={href}
          variant="secondary"
          withBorder={false}
          style={{ transitionDuration: "300ms" }}
        >
          {label}
        </SectionAction>
      );
  let headingContent = (
    <CENTERED.Provider value={centered}>
      {blockMode ? (
        blocks.get(IMAGE_BANNER_BLOCK_TYPES.heading)
      ) : (
        <ImageBannerHeading content={heading} headingLevel={headingLevel} />
      )}
    </CENTERED.Provider>
  );
  let eyebrowContent = blockMode
    ? blocks.get(IMAGE_BANNER_BLOCK_TYPES.eyebrow)
    : eyebrow && <p className={EYEBROW}>{eyebrow}</p>;
  let descriptionContent = blockMode
    ? blocks.get(IMAGE_BANNER_BLOCK_TYPES.description)
    : description && <p className={DESCRIPTION}>{description}</p>;
  let secondaryCTA = blockMode
    ? blocks.get(IMAGE_BANNER_BLOCK_TYPES.secondary)
    : secondaryLabel && (
        <SectionAction
          href={secondaryHref}
          style={{ transitionDuration: "300ms" }}
        >
          {secondaryLabel}
        </SectionAction>
      );

  return (
    <section
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "relative isolate flex w-full flex-col bg-text-main text-text-inverse",
        centered
          ? "min-h-[720px] justify-center overflow-hidden md:min-h-[972px]"
          : "min-h-[75vw] justify-end md:min-h-[min(56.25vw,972px)]",
        verticalPadding === "design-default"
          ? centered
            ? "py-10"
            : "py-8 min-[1024px]:py-20"
          : VERTICAL_PADDING_CLASSES[verticalPadding],
        className,
      )}
    >
      {backgroundImage?.url && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <ResponsivePicture
            src={backgroundImage.url}
            mobileSrc={responsiveImage?.url}
            sizes="100vw"
            alt=""
            className="absolute inset-0 size-full object-cover"
            objectPosition={imagePosition}
          />
          <div
            className={cn(
              "absolute inset-0",
              !manualOverlay &&
                (centered
                  ? "bg-media-overlay/19"
                  : "bg-media-overlay/20 min-[1024px]:hidden"),
            )}
            style={
              manualOverlay
                ? {
                    backgroundColor: `color-mix(in srgb, var(--color-media-overlay) ${overlayOpacity}%, transparent)`,
                  }
                : undefined
            }
          />
        </div>
      )}

      {centered ? (
        <>
          <div
            className={cn(
              "relative z-10 flex w-full flex-col items-center gap-8 text-center",
              marqueeText && "soundx-image-banner-content-with-marquee",
              contentWidthClass,
            )}
          >
            {eyebrowContent}
            {headingContent}
            {(primaryCTA || secondaryCTA) && (
              <div
                className={cn(
                  "flex max-w-full flex-col items-center justify-center gap-3 md:flex-row md:flex-wrap md:gap-5",
                  blockMode && "empty:hidden",
                )}
              >
                {primaryCTA}
                {secondaryCTA}
              </div>
            )}
          </div>
          {marqueeText && <ImageBannerMarquee text={marqueeText} />}
        </>
      ) : (
        <div
          className={cn(
            "relative grid w-full grid-cols-1 gap-2 [font-optical-sizing:none] md:grid-cols-2",
            contentWidthClass,
          )}
        >
          {headingContent}

          {(descriptionContent || primaryCTA) && (
            <div
              className={cn(
                "flex min-w-0 flex-col items-start gap-5 md:col-start-2",
                blockMode && "empty:hidden",
              )}
            >
              {descriptionContent}
              {primaryCTA}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export { schema } from "./schema";
