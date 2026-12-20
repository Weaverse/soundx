"use client";

import Link from "@/components/storefront-link";
import { useItemInstance } from "@weaverse/hydrogen/next";
import {
  Children,
  type CSSProperties,
  Fragment,
  isValidElement,
  type ReactNode,
  type Ref,
} from "react";
import { cn } from "@/lib/cn";
import { storefrontImageUrl } from "@/lib/storefront/image";
import {
  DEMO_ICON_PATHS,
  type DemoImage,
  type DemoInline,
  type DemoRichBlock,
  type DemoRowSlot,
} from "@/lib/storefront/product-demo";
import type { SpecificationGroup } from "@/lib/storefront/shopify/featured-product";
import { resolveHeading } from "@/sections/heading-level";
import type { BlockProps } from "@/sections/main-product";
import {
  useProductData,
  useProductEditorPreview,
} from "@/sections/main-product/context";
import {
  SECTION_VERTICAL_PADDING,
  type SectionLayoutProps,
} from "@/sections/section-layout";
import { elementAttributes } from "@/sections/weaverse-element";
import {
  DEMO_CONTENT_POSITIONS,
  DEMO_DEFAULT_CONTENT_POSITION,
  DEMO_DEFAULT_OVERLAY_OPACITY,
  DEMO_HEADINGS,
  DEMO_SPEC_KEYS,
  DEMO_SPEC_ITEM_SCHEMA,
} from "./schema";
import "./product-demo.css";

function useAuthoredChildren(children: ReactNode) {
  let instance = useItemInstance();
  let links = instance?.getSnapShot().children;
  if (Array.isArray(links) && links.length === 0) return [];

  return Children.toArray(children).flatMap((element) => {
    if (!isValidElement<{ id?: string }>(element) || !element.props.id)
      return [];
    let child = instance?.weaverse.itemInstances
      .get(element.props.id)
      ?.getSnapShot();
    // Keep hidden instances mounted so the SDK can subscribe to visibility.
    if (!child || child.deletedAt || child.deleted === true) return [];
    return [{ element, child }];
  });
}

function EmptyBlock({ title }: { title: string }) {
  return <p className="soundx-demo-empty">{title}</p>;
}

function DemoPhoto({
  url,
  alt,
  sizes,
  objectPosition,
}: DemoImage & {
  sizes: string;
  objectPosition?: CSSProperties["objectPosition"];
}) {
  let widths = [384, 640, 960, 1280];
  let urls = widths.map((width) => storefrontImageUrl(url, width));
  return (
    // Shopify serves the responsive widths. Local QA fixtures use static assets.
    // biome-ignore lint/performance/noImgElement: Shopify CDN responsive source
    <img
      src={urls[1]}
      srcSet={
        urls[0] === urls[1]
          ? undefined
          : urls.map((src, index) => `${src} ${widths[index]}w`).join(", ")
      }
      sizes={sizes}
      alt={alt}
      style={objectPosition ? { objectPosition } : undefined}
      loading="lazy"
      decoding="async"
    />
  );
}

export function ProductDemoSection({
  verticalPadding = "design-default",
  children,
  className,
  ref,
  ...rest
}: BlockProps & Pick<SectionLayoutProps, "verticalPadding">) {
  let authored = useAuthoredChildren(children);
  let editor = useProductEditorPreview();
  if (!authored.length && !editor) return null;

  return (
    <section
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "soundx-product-demo",
        SECTION_VERTICAL_PADDING[verticalPadding],
        className,
      )}
      data-editor={editor || undefined}
    >
      <div className="soundx-product-demo-inner">
        {authored.map(({ element }) => element)}
        {!authored.length && <EmptyBlock title="Product Description & Demo" />}
      </div>
    </section>
  );
}

type HeadingProps = BlockProps & { headingLevel?: string };

export function DemoHero({
  headingLevel,
  className,
  ref,
  ...rest
}: HeadingProps) {
  let { product, demo } = useProductData() ?? {};
  let editor = useProductEditorPreview();
  let headline = demo?.headline ?? product?.title.trim();
  let subheading = demo?.subheading ?? demo?.summary;
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "soundx-demo-hero-heading",
  );
  if (!headline && !subheading && !editor) return null;

  return (
    <header
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("soundx-demo-hero", className)}
    >
      {headline && <Heading className={typography}>{headline}</Heading>}
      {subheading && <p>{subheading}</p>}
      {!headline && !subheading && <EmptyBlock title="Hero" />}
    </header>
  );
}

function richInline(children: DemoInline[]) {
  return children.map((node, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: Shopify supplies ordered text runs without IDs.
    <Fragment key={index}>
      {node.type === "link" ? (
        <Link href={node.href} title={node.title}>
          {richInline(node.children)}
        </Link>
      ) : (
        renderText(node)
      )}
    </Fragment>
  ));
}

function renderText({
  value,
  bold,
  italic,
}: Extract<DemoInline, { type: "text" }>) {
  let text = italic ? <em>{value}</em> : value;
  return bold ? <strong>{text}</strong> : text;
}

function richCopy(blocks: DemoRichBlock[]) {
  return blocks.map((block, index) => {
    if (block.type === "list") {
      let List: "ol" | "ul" = block.ordered ? "ol" : "ul";
      return (
        // biome-ignore lint/suspicious/noArrayIndexKey: Shopify supplies ordered blocks without IDs.
        <List key={index} className="soundx-demo-copy soundx-demo-rich-list">
          {block.items.map((item, itemIndex) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: Shopify supplies ordered list items without IDs.
            <li key={itemIndex}>{richInline(item)}</li>
          ))}
        </List>
      );
    }
    let Tag: "p" | Extract<DemoRichBlock, { type: "heading" }>["tag"] =
      block.type === "heading" ? block.tag : "p";
    return (
      <Tag
        // biome-ignore lint/suspicious/noArrayIndexKey: Shopify supplies ordered blocks without IDs.
        key={index}
        className={
          block.type === "heading" ? "text-heading-h6" : "soundx-demo-copy"
        }
      >
        {richInline(block.children)}
      </Tag>
    );
  });
}

export function DemoEditorialRow({
  slot = "row1",
  imageOrder = "first",
  headingLevel,
  className,
  ref,
  ...rest
}: HeadingProps & { slot?: DemoRowSlot; imageOrder?: "first" | "last" }) {
  let row = useProductData()?.demo?.rows[slot];
  let editor = useProductEditorPreview();
  let imageLast = imageOrder === "last";
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h3",
    "text-heading-h6",
  );
  if (!row && !editor) return null;

  let media = row?.image && (
    <div className="soundx-demo-editorial-media">
      <DemoPhoto
        {...row.image}
        objectPosition={row.image.cropPosition ?? "center"}
        sizes="(min-width: 1400px) 596px, (min-width: 1024px) calc(50vw - 94px), (min-width: 640px) calc(50vw - 78px), calc(100vw - 40px)"
      />
    </div>
  );

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-demo-editorial", className)}
      data-slot={slot}
      data-image-order={imageLast ? "last" : "first"}
    >
      {!imageLast && media}
      {row ? (
        <div className="soundx-demo-editorial-text">
          {row.title && <Heading className={typography}>{row.title}</Heading>}
          {row.copy && richCopy(row.copy)}
          {(row.insightTitle || row.insightBody) && (
            <aside className="soundx-demo-insight">
              {row.insightTitle && <p>{row.insightTitle}</p>}
              {row.insightBody && (
                <p className="soundx-demo-copy">{row.insightBody}</p>
              )}
            </aside>
          )}
        </div>
      ) : (
        <EmptyBlock
          title={slot === "row2" ? "Editorial Row 2" : "Editorial Row 1"}
        />
      )}
      {imageLast && media}
    </div>
  );
}

function findSpec(groups: SpecificationGroup[] | undefined, key: unknown) {
  if (!DEMO_SPEC_KEYS.some(({ value }) => value === key)) return undefined;
  for (let group of groups ?? []) {
    let item = group.items.find(
      ({ key: itemKey, value }) =>
        itemKey === key &&
        (key === "microphone_count"
          ? /^(?:0|[1-9]\d*)$/.test(value.trim())
          : value.trim()),
    );
    if (item) return item;
  }
}

function formatStripSpecValue(key: string, value: string) {
  if (key !== "driver_size") return value;

  let size = value
    .trim()
    .match(/^([0-9]+)\s*mm\s+(?:beryllium-coated|dynamic|full-range)$/i);
  return size ? `${size[1]} mm` : value;
}

export function DemoSpecsStrip({
  backgroundColor,
  children,
  className,
  ref,
  ...rest
}: BlockProps & { backgroundColor?: string }) {
  let authored = useAuthoredChildren(children);
  let items = authored.filter(
    ({ child }) => child.type === DEMO_SPEC_ITEM_SCHEMA.type,
  );
  let editor = useProductEditorPreview();
  if (!editor && !items.some(({ child }) => !child.__hidden)) return null;

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-demo-strip", className)}
      style={{ backgroundColor: backgroundColor?.trim() || undefined }}
    >
      {items.length > 0 && <dl>{items.map(({ element }) => element)}</dl>}
      {editor && <EmptyBlock title="Specs Strip" />}
    </div>
  );
}

export function DemoSpecItem({
  specKey = "playtime",
  label,
  className,
  ref,
  ...rest
}: BlockProps & { specKey?: string; label?: string }) {
  let item = findSpec(useProductData()?.specifications, specKey);
  let keyLabel = DEMO_SPEC_KEYS.find(({ value }) => value === specKey)?.label;
  let displayLabel =
    label?.trim() || item?.label || keyLabel || "Specification";

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-demo-spec", className)}
    >
      <dt>{displayLabel}</dt>
      <dd>{formatStripSpecValue(specKey, item?.value ?? "0")}</dd>
    </div>
  );
}

type CardSectionProps = HeadingProps & {
  heading?: string;
  enableRadius?: boolean;
  cornerRadius?: number;
};

function demoCardRadius(enableRadius?: boolean, cornerRadius?: number) {
  if (enableRadius === false) return 0;
  if (
    typeof cornerRadius === "number" &&
    Number.isFinite(cornerRadius) &&
    cornerRadius > 0
  )
    return Math.min(cornerRadius, 40);
}

export function DemoFeatures({
  heading,
  headingLevel,
  enableRadius,
  cornerRadius,
  className,
  ref,
  ...rest
}: CardSectionProps) {
  let demo = useProductData()?.demo;
  let features = demo?.features ?? [];
  let title = heading?.trim()
    ? heading
    : (demo?.featuresHeading ?? DEMO_HEADINGS.features);
  let editor = useProductEditorPreview();
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h6",
  );
  if (!features.length && !editor) return null;

  let borderRadius = demoCardRadius(enableRadius, cornerRadius);

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-demo-card-section", className)}
    >
      <Heading className={typography}>{title}</Heading>
      {features.length ? (
        <ul className="soundx-demo-cards">
          {features.map(({ id, icon, title, description }) => (
            <li
              key={id}
              className="soundx-demo-feature"
              style={{ borderRadius }}
            >
              {icon && (
                <span className="soundx-demo-icon">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    width={20}
                    height={20}
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={DEMO_ICON_PATHS[icon]} />
                  </svg>
                </span>
              )}
              <div>
                <p className="soundx-demo-card-title">{title}</p>
                <p className="soundx-demo-copy">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyBlock title="Feature cards come from Shopify" />
      )}
    </div>
  );
}

export function DemoLifestyle({
  heading,
  headingLevel,
  enableRadius,
  cornerRadius,
  textColor,
  contentPosition = DEMO_DEFAULT_CONTENT_POSITION,
  overlayOpacity,
  className,
  ref,
  ...rest
}: CardSectionProps & {
  textColor?: string;
  contentPosition?: string;
  overlayOpacity?: number;
}) {
  let demo = useProductData()?.demo;
  let scenarios = demo?.scenarios ?? [];
  let title = heading?.trim()
    ? heading
    : (demo?.momentsHeading ?? DEMO_HEADINGS.lifestyle);
  let editor = useProductEditorPreview();
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h6",
  );
  if (!scenarios.length && !editor) return null;

  let [vertical, horizontal] = contentPosition?.trim().split(/\s+/) ?? [];
  let verticalPosition = DEMO_CONTENT_POSITIONS.vertical.includes(vertical)
    ? vertical
    : "bottom";
  let horizontalPosition = DEMO_CONTENT_POSITIONS.horizontal.includes(
    horizontal,
  )
    ? horizontal
    : "left";
  let borderRadius = demoCardRadius(enableRadius, cornerRadius);
  let color = textColor?.trim() || undefined;
  let opacity =
    typeof overlayOpacity === "number" && Number.isFinite(overlayOpacity)
      ? Math.max(0, Math.min(overlayOpacity, 100))
      : DEMO_DEFAULT_OVERLAY_OPACITY;
  let scenarioStyle: CSSProperties & { "--demo-overlay-opacity": string } = {
    borderRadius,
    "--demo-overlay-opacity": `${opacity}%`,
  };

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn(
        "soundx-demo-card-section soundx-demo-lifestyle",
        className,
      )}
    >
      <Heading className={typography}>{title}</Heading>
      {scenarios.length ? (
        <ul className="soundx-demo-cards">
          {scenarios.map(({ id, image, title, caption }) => (
            <li
              key={id}
              className="soundx-demo-scenario"
              data-vertical={verticalPosition}
              data-horizontal={horizontalPosition}
              style={scenarioStyle}
            >
              <DemoPhoto
                {...image}
                sizes="(min-width: 1400px) 403px, (min-width: 1024px) calc((100vw - 192px) / 3), (min-width: 640px) calc((100vw - 160px) / 3), calc(100vw - 40px)"
              />
              <div className="soundx-demo-scenario-content" style={{ color }}>
                <p className="soundx-demo-card-title">{title}</p>
                {caption && <p className="soundx-demo-copy">{caption}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyBlock title="Lifestyle cards come from Shopify" />
      )}
    </div>
  );
}
