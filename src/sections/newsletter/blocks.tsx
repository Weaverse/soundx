"use client";

import { type Ref, useId } from "react";
import { NewsletterUnavailable } from "@/components/newsletter-unavailable";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { NEWSLETTER_DEFAULTS } from "./schema";

type IntroProps = WeaverseElementProps & { content?: string };

export function NewsletterIntroLabel({
  content = NEWSLETTER_DEFAULTS.introLabel,
  className,
  ref,
  ...rest
}: IntroProps & { ref?: Ref<HTMLParagraphElement> }) {
  return (
    <p
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "font-sans text-[11px] leading-[normal] font-bold uppercase",
        className,
      )}
    >
      {content}
    </p>
  );
}

export function NewsletterHeading({
  content = NEWSLETTER_DEFAULTS.heading,
  headingLevel,
  className,
  ref,
  ...rest
}: IntroProps & { headingLevel?: string; ref?: Ref<HTMLHeadingElement> }) {
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h5 min-[1024px]:text-heading-h4",
  );
  return (
    <Heading
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("font-heading", typography, className)}
    >
      {content}
    </Heading>
  );
}

type NewsletterFormProps = WeaverseElementProps & {
  formLabel?: string;
  frequency?: string;
  formHeading?: string;
  headingLevel?: string;
  formHeadingColor?: string;
  ref?: Ref<HTMLElement>;
};

export function NewsletterForm({
  formLabel = NEWSLETTER_DEFAULTS.formLabel,
  frequency = NEWSLETTER_DEFAULTS.frequency,
  formHeading = NEWSLETTER_DEFAULTS.formHeading,
  headingLevel,
  formHeadingColor = NEWSLETTER_DEFAULTS.formHeadingColor,
  className,
  ref,
  ...rest
}: NewsletterFormProps) {
  let headingId = useId();
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h3",
    "text-heading-h5",
  );

  return (
    <section
      {...elementAttributes(rest)}
      ref={ref}
      aria-labelledby={headingId}
      className={cn("soundx-newsletter-form", className)}
    >
      <div className="flex flex-wrap justify-between gap-x-3 font-sans text-[10px] leading-[normal] font-medium uppercase">
        <p>{formLabel}</p>
        <p>{frequency}</p>
      </div>
      <Heading
        id={headingId}
        className={cn("font-heading", typography)}
        style={{ color: formHeadingColor }}
      >
        {formHeading}
      </Heading>
      <NewsletterUnavailable className="font-sans text-ui-base" />
    </section>
  );
}
