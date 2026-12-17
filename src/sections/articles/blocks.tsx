import { useItemInstance } from "@weaverse/hydrogen/next";
import Link from "@/components/storefront-link";
import type { Ref } from "react";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";

export function useArticlesPreview() {
  let weaverse = useItemInstance()?.weaverse;
  return weaverse?.isDesignMode || weaverse?.isPreviewMode;
}

export function ArticlesHeading({
  content,
  headingLevel,
  className,
  ref,
  ...rest
}: WeaverseElementProps & {
  content?: string;
  headingLevel?: string;
  ref?: Ref<HTMLHeadingElement>;
}) {
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h4",
  );
  return (
    <Heading
      {...elementAttributes(rest)}
      ref={ref}
      hidden={!content}
      className={cn("font-heading", typography, className)}
    >
      {content}
    </Heading>
  );
}

export function ArticlesViewAll({
  label,
  url,
  className,
  ref,
  ...rest
}: WeaverseElementProps & {
  label?: string;
  url?: string;
  ref?: Ref<HTMLAnchorElement | HTMLSpanElement>;
}) {
  let preview = useArticlesPreview();
  let href = url?.trim();
  let classes = cn("font-sans text-ui-base-medium", className);
  let attributes = elementAttributes(rest);
  if (label && href) {
    return (
      <Link
        {...attributes}
        ref={ref as Ref<HTMLAnchorElement>}
        href={href}
        className={classes}
      >
        {label}
      </Link>
    );
  }
  return (
    <span
      {...attributes}
      ref={ref as Ref<HTMLSpanElement>}
      className={classes}
      hidden={!preview || !label}
    >
      {preview ? label : null}
    </span>
  );
}
