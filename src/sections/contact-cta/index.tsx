"use client";

import { useItemInstance } from "@weaverse/hydrogen/next";
import type { Ref } from "react";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import { safeHref, SectionAction } from "@/sections/section-action";
import {
  SECTION_VERTICAL_PADDING,
  type SectionLayoutProps,
} from "@/sections/section-layout";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import "./contact-cta.css";

type ContactCtaProps = WeaverseElementProps &
  SectionLayoutProps & {
    heading?: string;
    headingLevel?: string;
    body?: string;
    buttonLabel?: string;
    buttonLink?: string;
    backgroundColor?: string;
    ref?: Ref<HTMLElement>;
  };

export default function ContactCta({
  heading,
  headingLevel,
  body,
  buttonLabel,
  buttonLink,
  backgroundColor,
  contentWidth = "design-default",
  verticalPadding = "design-default",
  ref,
  className,
  ...rest
}: ContactCtaProps) {
  let runtime = useItemInstance()?.weaverse;
  let editable = runtime?.isDesignMode || runtime?.isPreviewMode;
  let href = safeHref(buttonLink);
  let hasCopy = heading?.trim() || body?.trim();
  if (!editable && !hasCopy && !(href && buttonLabel?.trim())) return null;
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h6",
  );

  return (
    <section
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "soundx-contact-cta mx-auto text-text-main",
        contentWidth === "design-default" && "max-w-[1400px]",
        contentWidth === "fixed" && "max-w-page",
        contentWidth !== "full" && "px-5 min-[768px]:px-8",
        SECTION_VERTICAL_PADDING[verticalPadding],
        className,
      )}
    >
      <div
        className="flex flex-col items-start gap-4 rounded-md bg-background p-6 min-[768px]:flex-row min-[768px]:items-center min-[768px]:gap-6 min-[768px]:px-8 min-[768px]:py-7 min-[1024px]:gap-8 min-[1024px]:px-10 min-[1024px]:py-8"
        style={{ backgroundColor: backgroundColor?.trim() || undefined }}
      >
        {hasCopy && (
          <div className="grid min-w-0 gap-2 wrap-anywhere min-[768px]:flex-1">
            {heading?.trim() && (
              <Heading className={cn("font-heading", typography)}>
                {heading}
              </Heading>
            )}
            {body?.trim() && (
              <p className="font-body text-body whitespace-pre-line">{body}</p>
            )}
          </div>
        )}
        {buttonLabel?.trim() && (
          <SectionAction
            editableInactive
            href={href}
            variant="primary"
            className="max-w-full min-[768px]:max-w-[40%] whitespace-normal! wrap-anywhere duration-400! aria-disabled:cursor-not-allowed"
          >
            {buttonLabel}
          </SectionAction>
        )}
      </div>
    </section>
  );
}

export { schema } from "./schema";
