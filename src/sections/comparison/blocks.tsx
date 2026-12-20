"use client";

import { useItemInstance } from "@weaverse/hydrogen/next";
import Link from "@/components/storefront-link";
import { type Ref, useContext } from "react";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import { SectionAction } from "@/sections/section-action";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { COMPARISON_CONTEXT } from "./context";
import { COMPARISON_INTRO_DEFAULTS } from "./schema";

export type SectionHeadingContent = {
  sectionHeading?: string;
  sectionLinkLabel?: string;
  sectionLinkUrl?: string;
};

export type IntroContent = {
  eyebrow?: string | null;
  heading?: string | null;
  description?: string | null;
  buttonLabel?: string | null;
};

type IntroColors = {
  subheadingColor?: string | null;
  headingColor?: string | null;
  descriptionColor?: string | null;
  ctaTextColor?: string | null;
};

type BlockProps<T> = WeaverseElementProps & {
  headingLevel?: string;
  ref?: Ref<T>;
};

export function ComparisonSectionHeading({
  sectionHeading,
  sectionLinkLabel,
  sectionLinkUrl,
  headingLevel,
  className,
  ref,
  ...rest
}: SectionHeadingContent & BlockProps<HTMLElement>) {
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h4",
  );
  let preview = useItemInstance()?.weaverse.isPreviewMode;
  let linkClassName = "hidden font-sans text-ui-base-medium lg:block";

  return (
    <header
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("soundx-comparison-heading", className)}
    >
      {sectionHeading && (
        <Heading className={cn("font-heading", typography)}>
          {sectionHeading}
        </Heading>
      )}
      {sectionLinkLabel &&
        (preview && !sectionLinkUrl?.trim() ? (
          <span className={linkClassName}>{sectionLinkLabel}</span>
        ) : (
          <SectionAction
            href={sectionLinkUrl}
            textLink
            className={linkClassName}
          >
            {sectionLinkLabel}
          </SectionAction>
        ))}
    </header>
  );
}

export function ComparisonIntro({
  eyebrow,
  heading,
  description,
  buttonLabel,
  subheadingColor,
  headingColor,
  descriptionColor,
  ctaTextColor,
  headingLevel,
  useDesignDefaults = true,
  className,
  ref,
  ...rest
}: IntroContent &
  IntroColors &
  BlockProps<HTMLDivElement> & { useDesignDefaults?: boolean }) {
  let context = useContext(COMPARISON_CONTEXT);
  let cards = context?.cards;
  let href = context?.collectionHref?.trim();
  let defaults =
    COMPARISON_INTRO_DEFAULTS[cards ? "product-cards" : "spec-table"];
  let textColor = cards ? "#1A1A1A" : "#18181B";
  let actionStyle = { color: ctaTextColor?.trim() || textColor };
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    cards ? "text-heading-h4" : "text-[36px]/[1.15] font-bold",
  );
  if (useDesignDefaults) {
    eyebrow ??= defaults.eyebrow;
    heading ??= defaults.heading;
    description ??= defaults.description;
    buttonLabel ??= defaults.buttonLabel;
  }

  let textAction = buttonLabel && (
    <>
      {buttonLabel}
      <Icon name="arrow-right" size={16} />
    </>
  );

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("soundx-comparison-intro", className)}
    >
      {eyebrow && (
        <p
          className="soundx-comparison-eyebrow"
          style={{ color: subheadingColor?.trim() || textColor }}
        >
          {eyebrow}
        </p>
      )}
      {(heading || description) && (
        <div className="flex flex-col gap-4">
          {heading && (
            <Heading
              className={cn("font-heading wrap-break-word", typography)}
              style={{ color: headingColor?.trim() || textColor }}
            >
              {heading}
            </Heading>
          )}
          {description && (
            <p
              className="font-sans text-ui-base"
              style={{
                color:
                  descriptionColor?.trim() || (cards ? "#656565" : textColor),
                opacity: cards ? undefined : 0.8,
              }}
            >
              {description}
            </p>
          )}
        </div>
      )}
      {buttonLabel &&
        (cards ? (
          <SectionAction href={href} variant="primary" fullWidth showInactive>
            {buttonLabel}
          </SectionAction>
        ) : href ? (
          <Link
            href={href}
            className="soundx-comparison-text-action"
            style={actionStyle}
          >
            {textAction}
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="soundx-comparison-text-action"
            style={actionStyle}
          >
            {textAction}
          </button>
        ))}
    </div>
  );
}
