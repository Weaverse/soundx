import {
  useItemInstance,
  useTranslation,
  type WeaverseImage,
} from "@weaverse/hydrogen/next";
import Image from "next/image";
import Link from "@/components/storefront-link";
import type { Ref } from "react";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";

export function useInstaEditor() {
  let runtime = useItemInstance()?.weaverse;
  return Boolean(runtime?.isDesignMode || runtime?.isPreviewMode);
}

export function InstaHeading({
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
      className={cn(
        "soundx-insta-heading wrap-anywhere font-heading empty:min-h-[1lh]",
        typography,
        className,
      )}
    >
      {content}
    </Heading>
  );
}

export function InstaFollow({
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
  let editable = useInstaEditor();
  let href = url?.trim();
  let attributes = elementAttributes(rest);
  let classes = cn(
    "wrap-anywhere font-sans text-ui-base-medium empty:min-h-[1lh]",
    className,
  );

  if (href) {
    return (
      <Link
        {...attributes}
        ref={ref as Ref<HTMLAnchorElement>}
        href={href}
        className={cn(classes, "hover:underline focus-visible:underline")}
      >
        {label}
      </Link>
    );
  }
  return editable ? (
    <span {...attributes} ref={ref} className={classes}>
      {label}
    </span>
  ) : null;
}

function InstagramIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="soundx-insta-icon shrink-0"
    >
      <path d="M13.75 6.25V6.25833M3.33333 6.66667C3.33333 5.78261 3.68452 4.93477 4.30964 4.30964C4.93477 3.68452 5.78261 3.33333 6.66667 3.33333H13.3333C14.2174 3.33333 15.0652 3.68452 15.6904 4.30964C16.3155 4.93477 16.6667 5.78261 16.6667 6.66667V13.3333C16.6667 14.2174 16.3155 15.0652 15.6904 15.6904C15.0652 16.3155 14.2174 16.6667 13.3333 16.6667H6.66667C5.78261 16.6667 4.93477 16.3155 4.30964 15.6904C3.68452 15.0652 3.33333 14.2174 3.33333 13.3333V6.66667ZM7.5 10C7.5 10.663 7.76339 11.2989 8.23223 11.7678C8.70107 12.2366 9.33696 12.5 10 12.5C10.663 12.5 11.2989 12.2366 11.7678 11.7678C12.2366 11.2989 12.5 10.663 12.5 10C12.5 9.33696 12.2366 8.70107 11.7678 8.23223C11.2989 7.76339 10.663 7.5 10 7.5C9.33696 7.5 8.70107 7.76339 8.23223 8.23223C7.76339 8.70107 7.5 9.33696 7.5 10Z" />
    </svg>
  );
}

export function InstaItem({
  image,
  alt,
  url,
  credit,
  className,
  ref,
  ...rest
}: WeaverseElementProps & {
  image?: WeaverseImage;
  alt?: string;
  url?: string;
  credit?: string;
  ref?: Ref<HTMLAnchorElement | HTMLDivElement>;
}) {
  let editable = useInstaEditor();
  let { t } = useTranslation();
  let src = image?.url?.trim();
  if (!src && !editable) return null;

  let href = src && url?.trim();
  let handle = credit?.trim();
  let imageAlt = href
    ? alt?.trim() || image?.altText?.trim() || ""
    : (alt ?? image?.altText ?? "");
  let attributes = elementAttributes(rest);
  let classes = cn(
    "soundx-insta-tile relative overflow-hidden rounded-md bg-surface-subtle",
    className,
  );
  let translatedName = t("insta.openPost").trim();
  let linkName =
    imageAlt || handle
      ? undefined
      : translatedName && translatedName !== "insta.openPost"
        ? translatedName
        : STATIC_CONTENT.insta.openPost;
  let content = src ? (
    <>
      <Image
        src={src}
        alt={imageAlt}
        fill
        unoptimized={!src.startsWith("/")}
        loading="eager"
        sizes="(max-width: 358px) calc(100vw - 20px), 338px"
        className="pointer-events-none object-cover"
      />
      {handle && (
        <span className="soundx-insta-credit flex items-center gap-0.5 rounded-xs bg-background p-1 font-body text-body-semibold">
          <InstagramIcon />
          <span className="min-w-0 truncate">{handle}</span>
        </span>
      )}
    </>
  ) : (
    STATIC_CONTENT.insta.emptyImage
  );

  return href ? (
    <Link
      {...attributes}
      ref={ref as Ref<HTMLAnchorElement>}
      href={href}
      prefetch={false}
      aria-label={attributes["aria-label"] || linkName}
      className={classes}
    >
      {content}
    </Link>
  ) : (
    <div
      {...attributes}
      ref={ref as Ref<HTMLDivElement>}
      className={cn(classes, !src && "grid place-items-center p-4 text-center")}
    >
      {content}
    </div>
  );
}
