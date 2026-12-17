import { useItemInstance, type WeaverseImage } from "@weaverse/hydrogen/next";
import Link from "@/components/storefront-link";
import { createContext, type Ref, useContext } from "react";
import { cn } from "@/lib/cn";
import { resolveHeading } from "@/sections/heading-level";
import { SectionAction } from "@/sections/section-action";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import {
  COLLECTION_BANNER_IMAGE,
  COLLECTION_DEFAULT_HEADINGS,
  type CollectionLayout,
} from "./schema";

export const COLLECTION_LAYOUT = createContext<CollectionLayout>("banner-grid");

type HeadingControls = {
  headingLevel?: string | null;
};

type HeadingProps = WeaverseElementProps &
  HeadingControls & {
    content?: string | null;
    ref?: Ref<HTMLHeadingElement>;
  };

export function CollectionHeading({ content = null, ...props }: HeadingProps) {
  return <CollectionTitle {...props} content={content} />;
}

export function CollectionTitle({
  content,
  headingLevel,
  ref,
  className,
  ...rest
}: HeadingProps) {
  let layout = useContext(COLLECTION_LAYOUT);
  let title =
    content === null
      ? COLLECTION_DEFAULT_HEADINGS[layout === "tabs" ? "tabs" : "banner"]
      : content;
  let { tag: Heading, typography } = resolveHeading(
    headingLevel ?? undefined,
    "h2",
    "text-heading-h4",
  );

  return title ? (
    <Heading
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "font-heading",
        typography,
        "text-text-main",
        layout === "banner-grid" &&
          "wrap-break-word max-md:me-8 min-[1024px]:ms-1",
        layout === "split-banner" && "min-[1024px]:-ms-2",
        className,
      )}
    >
      {title}
    </Heading>
  ) : null;
}

export function CollectionViewAll({
  label,
  url,
  ref,
  className,
  ...rest
}: WeaverseElementProps & {
  label?: string | null;
  url?: string | null;
  ref?: Ref<HTMLAnchorElement | HTMLSpanElement>;
}) {
  let studio = useItemInstance()?.weaverse.isDesignMode;
  let layout = useContext(COLLECTION_LAYOUT);
  let href = url?.trim();
  let classes = cn(
    "font-sans text-ui-base-medium hover:underline",
    layout === "banner-grid" && "min-[1024px]:me-1",
    className,
  );
  if (!label) return null;

  if (href) {
    return (
      <Link
        {...elementAttributes(rest)}
        ref={ref as Ref<HTMLAnchorElement>}
        href={href}
        className={classes}
      >
        {label}
      </Link>
    );
  }
  return studio ? (
    <span
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLSpanElement>}
      className={classes}
    >
      {label}
    </span>
  ) : null;
}

export function CollectionBanner({
  image: desktopImage,
  mobileImage,
  heading,
  headingLevel,
  description,
  buttonLabel,
  buttonUrl,
  ref,
  className,
  ...rest
}: WeaverseElementProps &
  HeadingControls & {
    image?: WeaverseImage | null;
    mobileImage?: WeaverseImage | null;
    heading?: string | null;
    description?: string | null;
    buttonLabel?: string | null;
    buttonUrl?: string | null;
    ref?: Ref<HTMLDivElement>;
  }) {
  let split = useContext(COLLECTION_LAYOUT) === "split-banner";
  let image = desktopImage?.url
    ? desktopImage
    : mobileImage?.url
      ? mobileImage
      : COLLECTION_BANNER_IMAGE;
  let { tag: Heading, typography } = resolveHeading(
    headingLevel ?? undefined,
    "h3",
    split
      ? "text-heading-h5 min-[1024px]:text-heading-h4"
      : "text-heading-h5 min-[1024px]:text-heading-h3",
  );

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "soundx-collection-banner relative isolate flex flex-col overflow-hidden rounded-md bg-text-main p-9 text-text-inverse",
        split
          ? "items-center justify-center text-center md:max-[1024px]:rounded-sm"
          : "items-start justify-end max-md:py-8",
        className,
      )}
    >
      <picture>
        {desktopImage?.url && mobileImage?.url && (
          <source media="(width < 1024px)" srcSet={mobileImage.url} />
        )}
        <img
          src={image.url}
          alt=""
          width={image.width}
          height={image.height}
          loading="lazy"
          className="absolute inset-0 -z-10 size-full object-cover"
        />
      </picture>
      <div
        className={cn(
          "flex w-full max-w-[400px] flex-col gap-6",
          split ? "items-center" : "items-start",
        )}
      >
        {heading && (
          <Heading className={cn("wrap-break-word font-heading", typography)}>
            {heading}
          </Heading>
        )}
        {description && <p className="font-sans text-ui-base">{description}</p>}
        {buttonLabel && (
          <SectionAction
            href={buttonUrl ?? undefined}
            variant={split ? "secondary" : "primary"}
            withBorder={false}
            className="duration-300"
          >
            {buttonLabel}
          </SectionAction>
        )}
      </div>
    </div>
  );
}
