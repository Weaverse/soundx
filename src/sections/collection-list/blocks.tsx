import { useItemInstance } from "@weaverse/hydrogen/next";
import Link from "@/components/storefront-link";
import { createContext, type ReactNode, type Ref, useContext } from "react";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";

export const SHARED_EYEBROW_SLOT = createContext<
  ((text: string, anchor: ReactNode) => ReactNode) | null
>(null);

export function CollectionListHeading({
  content,
  headingLevel,
  ref,
  className,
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
  return content ? (
    <Heading
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("font-heading", typography, "text-text-main", className)}
    >
      {content}
    </Heading>
  ) : null;
}

export function CollectionListLink({
  label,
  url,
  ref,
  className,
  ...rest
}: WeaverseElementProps & {
  label?: string;
  url?: string;
  ref?: Ref<HTMLAnchorElement | HTMLSpanElement>;
}) {
  let studio = useItemInstance()?.weaverse.isDesignMode;
  let href = url?.trim();
  let classes = cn("font-sans text-ui-base-medium", className);
  if (!label) return null;

  return href ? (
    <Link
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLAnchorElement>}
      href={href}
      className={classes}
    >
      {label}
    </Link>
  ) : (
    <span
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLSpanElement>}
      className={classes}
      hidden={!studio}
    >
      {studio ? label : null}
    </span>
  );
}

export function CollectionListEyebrow({
  content,
  ref,
  className,
  ...rest
}: WeaverseElementProps & { content?: string; ref?: Ref<HTMLSpanElement> }) {
  let renderList = useContext(SHARED_EYEBROW_SLOT);
  let studio = useItemInstance()?.weaverse.isDesignMode;
  let text = content?.trim() ?? "";
  return renderList?.(
    text,
    text || studio ? (
      <span
        {...elementAttributes(rest)}
        ref={ref}
        hidden={!text}
        className={cn("font-sans text-ui-base", className)}
      >
        {text}
      </span>
    ) : null,
  );
}
