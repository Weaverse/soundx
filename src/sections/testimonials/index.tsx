"use client";

import { useItemInstance, useStudioSelection } from "@weaverse/hydrogen/next";
import {
  Children,
  isValidElement,
  type ReactNode,
  type Ref,
  useState,
} from "react";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import {
  SECTION_VERTICAL_PADDING,
  type SectionLayoutProps,
} from "@/sections/section-layout";
import { useChildSnapshots } from "@/sections/use-child-snapshots";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { TESTIMONIAL_BLOCK_CONTEXT } from "./blocks";
import {
  resolveActiveTestimonial,
  resolveTestimonial,
  type Testimonial,
} from "./content";
import {
  TESTIMONIAL_DEFAULTS,
  TESTIMONIAL_TYPES,
  type TestimonialsLayout,
} from "./schema";
import { TestimonialsView } from "./view";
import "./testimonials.css";

type TestimonialsProps = WeaverseElementProps &
  Pick<SectionLayoutProps, "verticalPadding"> & {
    children?: ReactNode;
    layout?: TestimonialsLayout;
    responsiveProfile?: "default" | "contact";
    ref?: Ref<HTMLElement>;
  };

export default function Testimonials({
  children,
  layout = TESTIMONIAL_DEFAULTS.layout,
  responsiveProfile,
  verticalPadding = "design-default",
  className,
  ref,
  ...rest
}: TestimonialsProps) {
  let instance = useItemInstance();
  let editable = Boolean(
    instance?.weaverse.isDesignMode || instance?.weaverse.isPreviewMode,
  );
  let { selectedItemId } = useStudioSelection();
  let blocks = useChildSnapshots(instance);
  let nodes = new Map<string, ReactNode>();
  Children.forEach(children, (node) => {
    if (isValidElement<{ id?: string }>(node) && node.props.id) {
      nodes.set(node.props.id, node);
    }
  });

  let entries: { entry: Testimonial; node: ReactNode }[] = [];
  let drafts: ReactNode[] = [];
  let heading: ReactNode;
  let previewDefaultId: string | undefined;
  let preferredKey = layout === "split" ? "woman" : "product";
  for (let block of blocks) {
    let node = nodes.get(block.id);
    if (!node || block.__hidden || block.deletedAt || block.deleted) continue;

    if (block.type === TESTIMONIAL_TYPES.heading && !heading) {
      heading = (
        <TESTIMONIAL_BLOCK_CONTEXT.Provider value={{ layout, editable }}>
          {node}
        </TESTIMONIAL_BLOCK_CONTEXT.Provider>
      );
    }
    if (block.type !== TESTIMONIAL_TYPES.item) continue;

    let entry = resolveTestimonial(block, layout, editable);
    let rendered = (
      <TESTIMONIAL_BLOCK_CONTEXT.Provider
        key={block.id}
        value={{ entry, layout, editable }}
      >
        {node}
      </TESTIMONIAL_BLOCK_CONTEXT.Provider>
    );
    if (entry) {
      entries.push({ entry, node: rendered });
      if (editable && block.previewKey === preferredKey) {
        previewDefaultId ??= entry.id;
      }
    } else if (editable) {
      drafts.push(rendered);
    }
  }

  let ids = entries.map(({ entry }) => entry.id);
  // Undefined follows the layout default. Null retains the first-item fallback
  // when an explicitly selected slide was removed and no entries remain.
  let [selectedId, select] = useState<string | null>();
  let [previousSelection, setPreviousSelection] = useState<string | null>(null);
  let currentSelection =
    editable && selectedItemId && ids.includes(selectedItemId)
      ? selectedItemId
      : null;
  let activeId = resolveActiveTestimonial(ids, selectedId, previewDefaultId);
  if (previousSelection !== currentSelection) {
    setPreviousSelection(currentSelection);
    if (currentSelection) {
      select(currentSelection);
    }
  } else if (selectedId && activeId !== selectedId) {
    select(activeId ?? null);
  } else if (selectedId === null && activeId) {
    select(activeId);
  }

  if (!editable && !entries.length) return null;

  return (
    <section
      {...elementAttributes({
        "aria-label": STATIC_CONTENT.testimonials.label,
        ...rest,
      })}
      className={cn(
        "soundx-testimonials",
        SECTION_VERTICAL_PADDING[verticalPadding],
        className,
      )}
      data-testimonials-layout={layout}
      data-testimonials-profile={
        layout === "split" && responsiveProfile === "contact"
          ? responsiveProfile
          : undefined
      }
      ref={ref}
    >
      <TestimonialsView
        entries={entries}
        layout={layout}
        activeId={activeId}
        heading={heading}
        drafts={drafts}
        editable={editable}
        select={select}
      />
    </section>
  );
}

export { schema } from "./schema";
