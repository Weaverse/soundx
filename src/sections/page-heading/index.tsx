"use client";

import { useItemInstance } from "@weaverse/hydrogen/next";
import type { Ref } from "react";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";

export default function PageHeading({
  heading,
  headingLevel,
  ref,
  className,
  ...rest
}: WeaverseElementProps & {
  heading?: string;
  headingLevel?: string;
  ref?: Ref<HTMLElement>;
}) {
  let editor = useItemInstance()?.weaverse;
  if (!heading?.trim() && !editor?.isDesignMode && !editor?.isPreviewMode)
    return null;
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h1",
    "text-heading-h4 min-[1024px]:text-heading-h3",
  );
  return (
    <section
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "mx-auto max-w-[1400px] px-5 pt-7 pb-6 min-[768px]:px-8 min-[768px]:pt-10 min-[1024px]:pb-8",
        className,
      )}
    >
      <Heading
        className={cn("font-heading text-text-main wrap-anywhere", typography)}
      >
        {heading}
      </Heading>
    </section>
  );
}

export { schema } from "./schema";
