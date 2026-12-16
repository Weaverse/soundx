"use client";

import { useItemInstance, type WeaverseImage } from "@weaverse/hydrogen/next";
import { Children, isValidElement, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/cn";
import { type HeadingTag, resolveHeading } from "@/sections/heading-level";
import { safeHref, SectionAction } from "@/sections/section-action";
import {
  SECTION_VERTICAL_PADDING,
  type SectionLayoutProps,
} from "@/sections/section-layout";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { SPLIT_IMAGE_TYPE } from "./schema";
import "./split.css";

type TextProps = WeaverseElementProps & { content?: string };

function useEditorCanvas() {
  let weaverse = useItemInstance()?.weaverse;
  return weaverse?.isDesignMode || weaverse?.isPreviewMode;
}

function SplitText({
  as: Tag,
  content,
  ref,
  className,
  ...rest
}: TextProps & {
  as: "p" | HeadingTag;
  ref?: Ref<HTMLParagraphElement | HTMLHeadingElement>;
}) {
  let editor = useEditorCanvas();
  let empty = !content?.trim();
  if (empty && !editor) return null;
  return (
    <Tag
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("wrap-break-word whitespace-pre-line", className)}
      data-empty-leaf={empty || undefined}
    >
      {empty ? null : content}
    </Tag>
  );
}

export function SplitSubheading({
  className,
  ...props
}: TextProps & { ref?: Ref<HTMLParagraphElement> }) {
  return (
    <SplitText
      {...props}
      as="p"
      className={cn(
        "soundx-split-subheading font-sans text-ui-base text-text-subtle",
        className,
      )}
    />
  );
}

export function SplitHeading({
  headingLevel,
  className,
  ...props
}: TextProps & { headingLevel?: string; ref?: Ref<HTMLHeadingElement> }) {
  let { tag, typography } = resolveHeading(
    headingLevel,
    "h2",
    "soundx-split-heading-default text-heading-h4",
  );
  return (
    <SplitText
      {...props}
      as={tag}
      className={cn("soundx-split-heading font-heading", typography, className)}
    />
  );
}

export function SplitParagraph({
  className,
  ...props
}: TextProps & { ref?: Ref<HTMLParagraphElement> }) {
  return (
    <SplitText
      {...props}
      as="p"
      className={cn("soundx-split-paragraph font-body text-body", className)}
    />
  );
}

export function SplitButton({
  label,
  url,
  className,
  ref,
  ...rest
}: WeaverseElementProps & {
  label?: string;
  url?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  let editor = useEditorCanvas();
  let text = label?.trim();
  let href = safeHref(url);
  if (!editor && (!href || !text)) return null;

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref}
      className={className}
      data-empty-leaf={!text || undefined}
    >
      {text && (
        <SectionAction
          editableInactive
          href={href}
          variant="primary"
          className="max-w-full whitespace-normal wrap-break-word duration-[400ms] aria-disabled:cursor-not-allowed"
        >
          {text}
        </SectionAction>
      )}
    </div>
  );
}

export function SplitImage({
  desktopImage,
  mobileImage,
  imageAltText,
  imagePosition,
  className,
  ref,
  ...rest
}: WeaverseElementProps & {
  desktopImage?: Partial<WeaverseImage>;
  mobileImage?: Partial<WeaverseImage>;
  imageAltText?: string;
  imagePosition?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  let editor = useEditorCanvas();
  let image = desktopImage?.url?.trim() ? desktopImage : mobileImage;
  let src = image?.url?.trim();
  if (!src && !editor) return null;

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("soundx-split-media relative bg-surface-subtle", className)}
      data-empty-leaf={!src || undefined}
    >
      {src && (
        <picture>
          {image !== mobileImage && mobileImage?.url?.trim() && (
            <source media="(width < 768px)" srcSet={mobileImage.url.trim()} />
          )}
          <img
            src={src}
            alt={imageAltText?.trim() ?? image?.altText ?? ""}
            width={image?.width}
            height={image?.height}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
            style={{ objectPosition: imagePosition }}
          />
        </picture>
      )}
    </div>
  );
}

export default function ImageWithTextSplit({
  children,
  variant,
  verticalPadding = "design-default",
  className,
  ref,
  ...rest
}: WeaverseElementProps &
  Pick<SectionLayoutProps, "verticalPadding"> & {
    children?: ReactNode;
    variant?: "default" | "editorial";
    ref?: Ref<HTMLElement>;
  }) {
  let instance = useItemInstance();
  let savedChildren = instance?.getSnapShot().children;
  let copy: ReactNode[] = [];
  let media: ReactNode[] = [];

  if (!(Array.isArray(savedChildren) && !savedChildren.length)) {
    // The SDK passes item references here. The registered leaves render their own settings.
    Children.forEach(children, (child) => {
      if (!isValidElement<{ id?: string }>(child) || !child.props.id) return;
      let type = instance?.weaverse.itemInstances.get(child.props.id)?.data
        .type;
      (type === SPLIT_IMAGE_TYPE ? media : copy).push(child);
    });
  }

  return (
    <section
      {...elementAttributes(rest)}
      data-variant={variant === "editorial" ? variant : undefined}
      ref={ref}
      className={cn(
        "soundx-image-with-text-split",
        SECTION_VERTICAL_PADDING[verticalPadding],
        className,
      )}
    >
      <div className="soundx-split-wrapper mx-auto px-page-mobile min-[768px]:px-page-tablet min-[1024px]:px-page-desktop">
        <div className="soundx-split-card rounded-md bg-surface-subtle text-text-main">
          <div className="soundx-split-copy flex min-w-0 flex-col items-start justify-center px-9 py-10 min-[768px]:px-10 min-[1024px]:px-16">
            {copy}
          </div>
          {media}
        </div>
      </div>
    </section>
  );
}

export { schema } from "./schema";
