"use client";

import { useItemInstance } from "@weaverse/hydrogen/next";
import Link from "@/components/storefront-link";
import type { RefCallback } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function safeHref(value: string | undefined) {
  let href = value?.trim();
  if (!href || href.startsWith("//") || /[\s\p{Cc}\\]/u.test(href))
    return undefined;

  // Restrict explicit schemes and validate absolute web URLs before passing them to Link.
  if (/^[a-z][a-z\d+.-]*:/iu.test(href)) {
    if (/^https?:\/\/[^/]/iu.test(href) && URL.canParse(href)) return href;
    if (/^(mailto|tel):[^/?#]/iu.test(href) && URL.canParse(href)) return href;
    return undefined;
  }
  return URL.canParse(href, "https://soundx.invalid") ? href : undefined;
}

type SectionActionProps = Pick<
  ButtonProps,
  "children" | "className" | "style" | "variant" | "withBorder" | "fullWidth"
> & {
  href?: string;
  textLink?: boolean;
  showInactive?: boolean;
  /** Keep a blank CTA visible in preview and selectable on the Studio canvas. */
  editableInactive?: boolean;
  attributes?: Record<string, string>;
  actionRef?: RefCallback<HTMLAnchorElement | HTMLButtonElement>;
};

export function SectionAction({
  href,
  textLink,
  showInactive,
  editableInactive,
  attributes,
  actionRef,
  children,
  className,
  ...buttonProps
}: SectionActionProps) {
  let weaverse = useItemInstance()?.weaverse;
  let studio = weaverse?.isDesignMode;
  let preview = editableInactive && weaverse?.isPreviewMode;
  // Native disabled buttons swallow the click Studio uses to select an item.
  let selectable = studio && editableInactive;
  let url = href?.trim();

  if (textLink) {
    if (url)
      return (
        <Link href={url} className={className}>
          {children}
        </Link>
      );
    return studio ? <span className={className}>{children}</span> : null;
  }

  if (url) {
    return (
      <Button
        {...attributes}
        href={url}
        className={className}
        ref={actionRef}
        {...buttonProps}
      >
        {children}
      </Button>
    );
  }

  return studio || preview || showInactive ? (
    <Button
      {...attributes}
      disabled={!selectable}
      aria-disabled={selectable || undefined}
      tabIndex={selectable ? -1 : undefined}
      className={cn(className, (studio || preview) && "disabled:opacity-100")}
      ref={actionRef}
      {...buttonProps}
    >
      {children}
    </Button>
  ) : null;
}
