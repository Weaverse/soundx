import { useItemInstance, useTranslation } from "@weaverse/hydrogen/next";
import {
  type CSSProperties,
  type Ref,
  Suspense,
  use,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { CollectionDirectoryTile } from "@/lib/storefront/collection-directory";
import { CollectionTile } from "@/sections/collection-directory/collection-tile";
import { COLLECTION_DIRECTORY_CONTEXT } from "@/sections/collection-directory/data-context";
import { COLLECTION_HERO_CONTEXT } from "@/sections/collection-hero/data-context";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";

import { COLLECTION_NAVIGATION_DIRECTORY_PROMISE } from "./data-context";
import {
  COLLECTION_NAVIGATION_DEFAULTS,
  type ContentWidth,
  type VerticalPadding,
} from "./schema";
import "./collection-navigation.css";

type CollectionNavigationProps = WeaverseElementProps & {
  contentWidth?: ContentWidth;
  verticalPadding?: VerticalPadding;
  visibleDesktop?: number;
  visibleTablet?: number;
  visibleMobile?: number;
  ref?: Ref<HTMLElement>;
};

type Direction = "next" | "previous";

const TABLET_QUERY = "(min-width: 768px)";
const DESKTOP_QUERY = "(min-width: 1024px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const SCROLL_TOLERANCE = 1;

function subscribeToBreakpoint(update: () => void) {
  let queries = [TABLET_QUERY, DESKTOP_QUERY].map((query) =>
    window.matchMedia(query),
  );
  for (let query of queries) query.addEventListener("change", update);
  return () => {
    for (let query of queries) query.removeEventListener("change", update);
  };
}

function getBreakpoint(): "desktop" | "tablet" | "mobile" {
  if (window.matchMedia(DESKTOP_QUERY).matches) return "desktop";
  if (window.matchMedia(TABLET_QUERY).matches) return "tablet";
  return "mobile";
}

function getServerBreakpoint() {
  return "mobile" as const;
}

function normalizeCount(count: number) {
  return Number.isFinite(count) ? Math.max(1, Math.floor(count)) : 1;
}

export function CollectionNavigationRail({
  tiles,
  currentHandle,
  visibleDesktop,
  visibleTablet,
  visibleMobile,
}: {
  tiles: CollectionDirectoryTile[];
  currentHandle?: string;
  visibleDesktop: number;
  visibleTablet: number;
  visibleMobile: number;
}) {
  let { t } = useTranslation();
  let id = useId();
  let track = useRef<HTMLDivElement>(null);
  let previous = useRef<HTMLButtonElement>(null);
  let next = useRef<HTMLButtonElement>(null);
  let pendingFocus = useRef<{
    from: HTMLButtonElement | null;
    to: HTMLButtonElement | null;
  } | null>(null);
  let breakpoint = useSyncExternalStore(
    subscribeToBreakpoint,
    getBreakpoint,
    getServerBreakpoint,
  );
  let counts = {
    desktop: normalizeCount(visibleDesktop),
    tablet: normalizeCount(visibleTablet),
    mobile: normalizeCount(visibleMobile),
  };
  let count = counts[breakpoint];
  let activeIndex = tiles.findIndex((tile) => tile.handle === currentHandle);
  let targetGroup = Math.max(0, Math.floor(activeIndex / count));
  let placementKey = JSON.stringify([
    currentHandle,
    count,
    targetGroup,
    activeIndex !== -1,
  ]);
  let placedKey = useRef<string | null>(null);
  let [hasPlaced, setHasPlaced] = useState(false);
  // The server renders mobile grouping. Hide the initial frame only where
  // that markup or the actual breakpoint needs to scroll to the active tile.
  let pendingBreakpoints = hasPlaced
    ? undefined
    : Object.entries(counts)
        .filter(([, size]) => activeIndex >= Math.min(counts.mobile, size))
        .map(([name]) => name)
        .join(" ") || undefined;
  let groups: CollectionDirectoryTile[][] = [];
  for (let start = 0; start < tiles.length; start += count) {
    groups.push(tiles.slice(start, start + count));
  }
  let [position, setPosition] = useState({
    group: 0,
    atStart: true,
    atEnd: false,
  });
  let activeGroup = groups[Math.min(position.group, groups.length - 1)];
  let showPrevious = groups.length > 1 && !position.atStart;
  let showNext = groups.length > 1 && !position.atEnd;

  // The App Router can hide and later reveal a cached route (Back/Forward).
  // Its DOM scroll offset can reset even though React preserves the refs.
  useLayoutEffect(() => {
    return () => {
      placedKey.current = null;
    };
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: A length change can change the end offset without resizing the track.
  useLayoutEffect(() => {
    let viewport = track.current;
    // The hydration snapshot can still be mobile on a wider screen.
    if (!viewport || breakpoint !== getBreakpoint()) return;

    let update = () => {
      let style = getComputedStyle(viewport);
      let width = Number.parseFloat(style.width);
      if (!width) return;

      let needsPlacement = placedKey.current !== placementKey;
      if (needsPlacement) {
        let sign = style.direction === "rtl" ? -1 : 1;
        let left = sign * targetGroup * width;
        if (Math.abs(viewport.scrollLeft - left) > SCROLL_TOLERANCE) {
          viewport.scrollTo({ left, behavior: "instant" });
        }
        placedKey.current = placementKey;
        pendingFocus.current = null;
        setHasPlaced(true);
      }

      let offset = Math.abs(viewport.scrollLeft);
      let group = Math.round(offset / width);
      let atStart = offset <= SCROLL_TOLERANCE;
      let atEnd = viewport.scrollWidth - width - offset <= SCROLL_TOLERANCE;

      if (!needsPlacement) {
        if (atStart && !atEnd && document.activeElement === previous.current) {
          pendingFocus.current = { from: previous.current, to: next.current };
        } else if (
          atEnd &&
          !atStart &&
          document.activeElement === next.current
        ) {
          pendingFocus.current = { from: next.current, to: previous.current };
        }
      }

      setPosition((current) =>
        current.group === group &&
        current.atStart === atStart &&
        current.atEnd === atEnd
          ? current
          : { group, atStart, atEnd },
      );
    };

    let observer = new ResizeObserver(update);
    observer.observe(viewport);
    viewport.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      viewport.removeEventListener("scroll", update);
    };
  }, [breakpoint, placementKey, targetGroup, tiles.length]);

  useLayoutEffect(() => {
    let transfer = pendingFocus.current;
    pendingFocus.current = null;
    if (
      transfer?.from?.hidden &&
      transfer.to &&
      !transfer.to.hidden &&
      (document.activeElement === transfer.from ||
        document.activeElement === document.body)
    ) {
      transfer.to.focus({ preventScroll: true });
    }
  });

  function move(direction: Direction) {
    let viewport = track.current;
    if (!viewport?.clientWidth) return;

    let width = Number.parseFloat(getComputedStyle(viewport).width);
    let offset = Math.abs(viewport.scrollLeft);
    let group = Math.round(offset / width);
    let target = Math.max(
      0,
      Math.min(groups.length - 1, group + (direction === "next" ? 1 : -1)),
    );
    let sign = getComputedStyle(viewport).direction === "rtl" ? -1 : 1;
    viewport.scrollTo({
      left: sign * target * width,
      behavior: window.matchMedia(REDUCED_MOTION_QUERY).matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <div
      className="soundx-collection-navigation__rail"
      data-pending-breakpoints={pendingBreakpoints}
      style={
        {
          "--navigation-count": count,
          "--navigation-active-count": activeGroup.length,
        } as CSSProperties
      }
    >
      {(["previous", "next"] as const).map((direction) => (
        <Button
          key={direction}
          size="icon"
          variant="secondary"
          withBorder={false}
          className="soundx-collection-navigation__button"
          data-direction={direction}
          hidden={direction === "previous" ? !showPrevious : !showNext}
          ref={direction === "previous" ? previous : next}
          aria-controls={id}
          aria-label={t(
            direction === "previous"
              ? "collection.navigationPrevious"
              : "collection.navigationNext",
          )}
          onClick={() => move(direction)}
        >
          {/* biome-ignore lint/performance/noImgElement: The local arrow has fixed native dimensions. */}
          <img
            src="/icons/articles-arrow-left.svg"
            alt=""
            width={20}
            height={20}
          />
        </Button>
      ))}
      <div className="soundx-collection-navigation__track" id={id} ref={track}>
        {groups.map((group) => (
          <ul
            className="soundx-collection-navigation__panel"
            key={group[0].id}
            // biome-ignore lint/a11y/noRedundantRoles: Preserve Safari list semantics with markers removed.
            role="list"
          >
            {group.map((tile) => (
              <li className="soundx-collection-navigation__item" key={tile.id}>
                <CollectionTile
                  {...tile}
                  aria-current={
                    tile.handle === currentHandle ? "page" : undefined
                  }
                />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

export default function CollectionNavigation(props: CollectionNavigationProps) {
  let {
    contentWidth = COLLECTION_NAVIGATION_DEFAULTS.contentWidth,
    verticalPadding = COLLECTION_NAVIGATION_DEFAULTS.verticalPadding,
    visibleMobile = COLLECTION_NAVIGATION_DEFAULTS.visibleMobile,
  } = props;

  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className={cn("soundx-collection-navigation", props.className)}
          data-content-width={contentWidth}
          data-vertical-padding={verticalPadding}
        >
          <div
            className="soundx-collection-navigation__rail"
            style={
              {
                "--navigation-count": normalizeCount(visibleMobile),
              } as CSSProperties
            }
          >
            <div className="soundx-collection-navigation__placeholder" />
          </div>
        </div>
      }
    >
      <CollectionNavigationContent {...props} />
    </Suspense>
  );
}

function CollectionNavigationContent({
  contentWidth = COLLECTION_NAVIGATION_DEFAULTS.contentWidth,
  verticalPadding = COLLECTION_NAVIGATION_DEFAULTS.verticalPadding,
  visibleDesktop = COLLECTION_NAVIGATION_DEFAULTS.visibleDesktop,
  visibleTablet = COLLECTION_NAVIGATION_DEFAULTS.visibleTablet,
  visibleMobile = COLLECTION_NAVIGATION_DEFAULTS.visibleMobile,
  className,
  ref,
  ...rest
}: CollectionNavigationProps) {
  let pendingDirectory = useContext(COLLECTION_NAVIGATION_DIRECTORY_PROMISE);
  let resolvedDirectory = useContext(COLLECTION_DIRECTORY_CONTEXT);
  let directory = pendingDirectory ? use(pendingDirectory) : resolvedDirectory;
  let currentHandle = useContext(COLLECTION_HERO_CONTEXT)?.handle;
  let runtime = useItemInstance()?.weaverse;
  let { t } = useTranslation();
  let tiles = directory?.status === "ready" ? directory.tiles : undefined;
  if (!tiles?.length && !runtime?.isDesignMode && !runtime?.isPreviewMode) {
    return null;
  }

  return (
    <nav
      aria-label={t("collection.navigation")}
      {...elementAttributes(rest)}
      className={cn("soundx-collection-navigation", className)}
      data-content-width={contentWidth}
      data-vertical-padding={verticalPadding}
      ref={ref}
    >
      {tiles?.length ? (
        <CollectionNavigationRail
          tiles={tiles}
          currentHandle={currentHandle}
          visibleDesktop={visibleDesktop}
          visibleTablet={visibleTablet}
          visibleMobile={visibleMobile}
        />
      ) : (
        <p className="text-center font-sans text-ui-base-medium text-text-main">
          {t(
            directory?.status === "error"
              ? "collections.error"
              : directory
                ? "collections.empty"
                : "collection.navigationPreview",
          )}
        </p>
      )}
    </nav>
  );
}

export { schema } from "./schema";
