"use client";

import { type Ref, useId } from "react";
import { Button } from "@/components/ui/button";
import { InputUnderline } from "@/components/ui/input-underline";
import { cn } from "@/lib/cn";
import { useNewsletter } from "@/lib/newsletter/use-newsletter";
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
  emailLabel?: string;
  emailPlaceholder?: string;
  submitLabel?: string;
  ref?: Ref<HTMLFormElement>;
};

export function NewsletterForm({
  formLabel = NEWSLETTER_DEFAULTS.formLabel,
  frequency = NEWSLETTER_DEFAULTS.frequency,
  formHeading = NEWSLETTER_DEFAULTS.formHeading,
  headingLevel,
  formHeadingColor = NEWSLETTER_DEFAULTS.formHeadingColor,
  emailLabel = NEWSLETTER_DEFAULTS.emailLabel,
  emailPlaceholder = NEWSLETTER_DEFAULTS.emailPlaceholder,
  submitLabel = NEWSLETTER_DEFAULTS.submitLabel,
  className,
  ref,
  ...rest
}: NewsletterFormProps) {
  let { ready, pending, result, submit, clearResult, copy } = useNewsletter();
  let emailId = useId();
  let headingId = useId();
  let consentId = useId();
  let feedbackId = useId();
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h3",
    "text-heading-h5",
  );
  return (
    <form
      {...elementAttributes(rest)}
      ref={ref}
      method="post"
      aria-labelledby={headingId}
      aria-busy={pending}
      className={cn("soundx-newsletter-form", className)}
      onSubmit={(event) => {
        event.preventDefault();
        let form = event.currentTarget;
        let input = form.elements.namedItem(emailId);
        if (input instanceof HTMLInputElement) void submit(form, input.value);
      }}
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
      <div className="min-w-0">
        <div className="flex min-w-0 flex-col gap-4 min-[768px]:flex-row min-[768px]:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor={emailId} className="sr-only">
              {emailLabel.trim() || NEWSLETTER_DEFAULTS.emailLabel}
            </label>
            <InputUnderline
              id={emailId}
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              disabled={!ready}
              readOnly={pending}
              placeholder={emailPlaceholder}
              aria-invalid={result === "invalid"}
              aria-describedby={
                result === "invalid" ? `${consentId} ${feedbackId}` : consentId
              }
              onChange={clearResult}
              className="pt-3 min-[768px]:pt-0"
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            withBorder={false}
            fullWidth
            disabled={!ready || pending}
            className="max-w-full whitespace-normal [overflow-wrap:anywhere] focus-visible:outline-white min-[768px]:w-fit min-[768px]:max-w-[60%] min-[1024px]:w-40"
          >
            {pending ? copy("submitting") : submitLabel}
          </Button>
        </div>
        <p id={consentId} className="mt-3 font-sans text-ui-base">
          {copy("consent")}
        </p>
        <div
          id={feedbackId}
          role="status"
          aria-atomic="true"
          className="font-sans text-ui-base"
        >
          {result && <p className="mt-3">{copy(result)}</p>}
        </div>
      </div>
    </form>
  );
}
