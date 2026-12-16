"use client";

import { useItemInstance } from "@weaverse/hydrogen/next";
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactNode,
  type Ref,
  useMemo,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/cn";
import { trackSectionHoverInput } from "@/sections/interaction";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { HighlightHeading, HighlightLabel } from "./blocks";
import { HIGHLIGHT_CONTENT_TYPES, type HighlightSettings } from "./schema";
import "./highlight.css";

type ItemInstance = NonNullable<ReturnType<typeof useItemInstance>>;

function usePrincipleBlocks(
  instance: ItemInstance | null,
  children: ReactNode,
) {
  // The SDK creates new wrappers even when Studio splices links in place.
  let store = useMemo(() => {
    let nodes = new Map<string, ReactNode>();
    Children.forEach(children, (node) => {
      if (isValidElement<{ id?: string }>(node) && node.props.id) {
        let { id } = node.props;
        nodes.set(id, cloneElement(node, { key: id }));
      }
    });
    let root = instance?.getSnapShot();
    let links = root?.children as { id: string }[] | undefined;
    let ids = Array.isArray(links) ? links.map(({ id }) => id) : root?.childIds;
    let items = [...new Set(ids)].flatMap((id) => {
      if (typeof id !== "string" || !nodes.has(id)) return [];
      let item = instance?.weaverse.itemInstances.get(id) as
        | ItemInstance
        | undefined;
      return item ? [item] : [];
    });
    let snapshots = items.map((item) => item.getSnapShot());
    return {
      nodes,
      subscribe(notify: () => void) {
        let subscriptions = items.map((item) => item.subscribe(notify));
        return () => {
          for (let unsubscribe of subscriptions) unsubscribe();
        };
      },
      getSnapshot() {
        if (
          items.some((item, index) => item.getSnapShot() !== snapshots[index])
        ) {
          snapshots = items.map((item) => item.getSnapShot());
        }
        return snapshots;
      },
    };
  }, [instance, children]);

  let blocks = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
  return { blocks, nodes: store.nodes };
}

export default function Highlight({
  layout,
  headingAlignment,
  heading,
  headingLevel,
  useContentBlocks,
  eyebrow,
  children,
  className,
  ref,
  ...rest
}: WeaverseElementProps &
  HighlightSettings & {
    heading?: string;
    headingLevel?: string;
    ref?: Ref<HTMLElement>;
    eyebrow?: string;
    children?: ReactNode;
  }) {
  let benefits = layout === "benefit-cards";
  let principles = layout === "principle-cards";
  let instance = useItemInstance();
  let { blocks, nodes } = usePrincipleBlocks(
    principles ? instance : null,
    principles ? children : null,
  );
  let links = instance?.getSnapShot().children;
  let headingBlock: ReactNode;
  let labelBlock: ReactNode;
  let items: ReactNode[] = [];

  // Studio can append to the SDK array in place. Read the current React
  // children every render, excluding stale childIds after an explicit clear.
  if (principles) {
    for (let block of blocks) {
      if (block.__hidden || block.hidden || block.deleted || block.deletedAt)
        continue;
      let node = nodes.get(block.id);
      if (!node) continue;
      if (block.type === HIGHLIGHT_CONTENT_TYPES.heading) headingBlock ??= node;
      if (block.type === "highlight-benefit") items.push(node);
    }
  } else if (!Array.isArray(links) || links.length > 0) {
    for (let node of Children.toArray(children)) {
      if (!isValidElement<{ id?: string; "data-wv-type"?: string }>(node))
        continue;
      let id = node.props.id;
      let type =
        node.props["data-wv-type"] ??
        (id && instance?.weaverse.itemInstances.get(id)?.getSnapShot().type);
      switch (type) {
        case HIGHLIGHT_CONTENT_TYPES.heading:
          headingBlock ??= node;
          break;
        case HIGHLIGHT_CONTENT_TYPES.label:
          labelBlock ??= node;
          break;
        default:
          items.push(id ? cloneElement(node, { key: id }) : node);
      }
    }
  }

  let title =
    useContentBlocks === true
      ? headingBlock
      : heading && (
          <HighlightHeading heading={heading} headingLevel={headingLevel} />
        );
  let label = principles
    ? null
    : useContentBlocks === true
      ? labelBlock
      : eyebrow && <HighlightLabel eyebrow={eyebrow} />;

  return (
    <section
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "soundx-highlight",
        benefits && "md:max-[1024px]:font-sans",
        className,
      )}
      data-highlight-layout={
        principles ? "principles" : benefits ? "benefits" : "technology"
      }
      onPointerOver={principles ? undefined : trackSectionHoverInput}
    >
      <div className="soundx-highlight-container">
        {(title || label) && (
          <header
            className="soundx-highlight-header"
            style={
              headingAlignment && headingAlignment !== "design-default"
                ? { textAlign: headingAlignment }
                : undefined
            }
          >
            {label}
            {title}
          </header>
        )}
        {(!principles || items.length > 0) && (
          <div
            className="soundx-highlight-grid"
            data-highlight-count={principles ? items.length : undefined}
          >
            {items}
          </div>
        )}
      </div>
    </section>
  );
}

export { schema } from "./schema";
