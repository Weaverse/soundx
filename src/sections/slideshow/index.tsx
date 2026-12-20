"use client";

import { useItemInstance, type WeaverseImage } from "@weaverse/hydrogen/next";
import Image from "next/image";
import {
  type ReactNode,
  useContext,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import {
  HOME_HERO_SLIDESHOW,
  SLIDESHOW_CONTEXT,
  type SlideshowHeight,
} from "./context";
import { SLIDESHOW_HEADING_TYPE } from "./schema";
import "./slideshow.css";

type ItemInstance = NonNullable<ReturnType<typeof useItemInstance>>;

function childIds(data: ItemInstance["data"]): string[] {
  if (
    data.children?.length ||
    (data.useContentBlocks === true && Array.isArray(data.children))
  ) {
    return data.children.map(({ id }: { id: string }) => id);
  }
  return data.childIds ?? [];
}

function readSlides(instance: ItemInstance | null, studio: boolean) {
  let subscriptions = new Set<ItemInstance>();
  let slides: { id: string; heading?: string }[] = [];
  if (!instance) return { slides, subscriptions };

  let items = instance.weaverse.itemInstances;
  subscriptions.add(instance);
  for (let id of childIds(instance.data)) {
    let block = items.get(id);
    if (!block) continue;
    subscriptions.add(block);
    let slide = block.getSnapShot();
    let desktopImage = slide.desktopImage as WeaverseImage | undefined;
    let mobileImage = slide.mobileImage as WeaverseImage | undefined;
    if (
      slide.type !== "slideshow-slide" ||
      slide.__hidden ||
      !(studio || desktopImage?.url || mobileImage?.url)
    ) {
      continue;
    }

    let heading: string | undefined;
    if (slide.useContentBlocks === true) {
      for (let headingId of childIds(slide)) {
        let leaf = items.get(headingId);
        if (!leaf || leaf.data.type !== SLIDESHOW_HEADING_TYPE) continue;
        subscriptions.add(leaf);
        let content = leaf.getSnapShot();
        if (!content.__hidden && typeof content.heading === "string") {
          heading ??= content.heading.trim() || undefined;
        }
      }
    } else {
      heading = slide.heading;
    }
    slides.push({ id, heading });
  }
  return { slides, subscriptions };
}

export default function Slideshow({
  layout,
  height = "design-default",
  useContentBlocks,
  children,
  className,
  ...rest
}: WeaverseElementProps & {
  layout?: "side-dots" | "centered-dots";
  height?: SlideshowHeight;
  useContentBlocks?: boolean;
  children?: ReactNode;
}) {
  let instance = useItemInstance();
  let homeHeroId = useContext(HOME_HERO_SLIDESHOW);
  let studio = instance?.weaverse.isDesignMode ?? false;
  let snapshot = () => {
    let { slides, subscriptions } = readSlides(instance, studio);
    return JSON.stringify({
      slides,
      // Rebind listeners even when replacing a Heading with identical copy.
      ids: Array.from(subscriptions, (item) => item.data.id),
    });
  };
  let serialized = useSyncExternalStore(
    (notify) => {
      let { subscriptions } = readSlides(instance, studio);
      let unsubscribe = Array.from(subscriptions, (item) =>
        item.subscribe(notify),
      );
      if (instance) unsubscribe.push(instance.weaverse.subscribe(notify));
      return () => {
        for (let off of unsubscribe) off();
      };
    },
    snapshot,
    snapshot,
  );
  let { slides } = JSON.parse(serialized) as Pick<
    ReturnType<typeof readSlides>,
    "slides"
  >;
  let savedChildren = instance?.data.children;
  let renderedSlides =
    useContentBlocks === true &&
    Array.isArray(savedChildren) &&
    savedChildren.length === 0
      ? null
      : children;
  let [selection, setSelection] = useState<{
    id?: string;
    pendingId?: string;
    visited: ReadonlySet<string>;
  }>();
  let firstId = slides[0]?.id;
  let activeId =
    slides.find((slide) => slide.id === selection?.id)?.id ?? firstId;
  let centered = layout === "centered-dots";
  let hasDots = slides.length > 1;

  function select(id: string) {
    setSelection((current) => {
      if (id === firstId || current?.visited.has(id) || studio) {
        return { id, visited: current?.visited ?? new Set() };
      }
      return {
        id: current?.id,
        pendingId: id,
        visited: current?.visited ?? new Set(),
      };
    });
  }

  function activate(id: string) {
    setSelection((current) =>
      current?.pendingId === id
        ? { id, visited: new Set([...current.visited, id]) }
        : current,
    );
  }

  return (
    <section
      {...elementAttributes(rest)}
      hidden={!activeId}
      className={cn("soundx-slideshow", className)}
      data-layout={centered ? "centered" : "side"}
      data-height={height}
      data-has-dots={hasDots}
    >
      <SLIDESHOW_CONTEXT.Provider
        value={{
          activeId,
          firstId,
          visited: selection?.visited,
          pendingId: selection?.pendingId,
          activate,
          priority: !!homeHeroId && homeHeroId === instance?.data.id,
          height,
          centered,
          studio,
        }}
      >
        <div className="soundx-slideshow-track">{renderedSlides}</div>
      </SLIDESHOW_CONTEXT.Provider>
      {hasDots && (
        <div className="soundx-slideshow-dots">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              aria-label={STATIC_CONTENT.slideshow.goToSlide(
                index + 1,
                slide.heading,
              )}
              aria-current={activeId === slide.id ? "true" : undefined}
              onClick={() => select(slide.id)}
            >
              <Image
                src="/icons/slideshow/dot-default.svg"
                alt=""
                width={32}
                height={32}
                unoptimized
              />
              <Image
                src="/icons/slideshow/dot-active.svg"
                alt=""
                width={32}
                height={32}
                unoptimized
                className="soundx-slideshow-ring"
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
export { schema } from "./schema";
