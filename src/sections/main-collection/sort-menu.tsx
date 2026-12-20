"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import Link from "@/components/storefront-link";
import {
  type KeyboardEvent,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
} from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { MainCollectionData } from "./data-context";
import { PAGINATION_CONTEXT } from "./pagination";

type SortOptions = Extract<
  MainCollectionData,
  { status: "ready" }
>["sortOptions"];

// Section Preview can replace the Toolbar when the new server data arrives.
let restoreFocusAt: string | undefined;

export function SortMenu({
  options,
  sourceHref,
}: {
  options: SortOptions;
  sourceHref?: string;
}) {
  let menuId = useId();
  let trigger = useRef<HTMLButtonElement>(null);
  let menu = useRef<HTMLDivElement>(null);
  let pagination = useContext(PAGINATION_CONTEXT);
  let { t } = useTranslation();
  let sortLabel = t("mainCollection.sort");
  let activeOption = options?.find(({ selected }) => selected);
  let triggerLabel =
    activeOption && activeOption.label !== "sortRelevance"
      ? t("mainCollection.sortWithSelection", {
          label: sortLabel,
          selection: t(`mainCollection.${activeOption.label}`),
        })
      : sortLabel;

  useEffect(() => {
    if (!sourceHref || restoreFocusAt !== sourceHref) return;
    let frame = requestAnimationFrame(() => {
      if (restoreFocusAt !== sourceHref) return;
      restoreFocusAt = undefined;
      if (document.activeElement === document.body) {
        trigger.current?.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [sourceHref]);

  let place = useCallback(() => {
    let popup = menu.current;
    let button = trigger.current;
    if (!popup?.matches(":popover-open") || !button) return;
    let viewport = document.documentElement;
    let { top, bottom, right } = button.getBoundingClientRect();
    let above = top - 16;
    let below = viewport.clientHeight - bottom - 16;
    // Keep the measured placement through exit. CSS must not flip it again.
    popup.style.setProperty("position-try-fallbacks", "none");
    let flip = popup.scrollHeight > below;
    popup.style.setProperty("--sort-enter-offset", flip ? "4px" : "-4px");
    let space = flip ? above : below;
    popup.style.maxHeight = `${space >= 53 ? space : viewport.clientHeight - 16}px`;
    popup.style.top = `${Math.max(
      8,
      Math.min(
        flip ? top - 8 - popup.offsetHeight : bottom + 8,
        viewport.clientHeight - 8 - popup.offsetHeight,
      ),
    )}px`;
    popup.style.left = `${Math.max(8, Math.min(right, viewport.clientWidth - 8) - popup.offsetWidth)}px`;
  }, []);

  useEffect(() => {
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [place]);

  function focusChoice(position: "first" | "last" | "selected") {
    let choices = menu.current?.querySelectorAll<HTMLAnchorElement>("a");
    if (!choices?.length) return;
    let selected = menu.current?.querySelector<HTMLAnchorElement>(
      '[aria-checked="true"]',
    );
    let choice =
      position === "last"
        ? choices[choices.length - 1]
        : position === "selected"
          ? (selected ?? choices[0])
          : choices[0];
    choice?.focus({
      preventScroll: true,
    });
  }

  function dismiss() {
    menu.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  }

  function onMenuKey(event: KeyboardEvent<HTMLDivElement>) {
    let choices = Array.from(event.currentTarget.querySelectorAll("a"));
    let index = choices.indexOf(document.activeElement as HTMLAnchorElement);
    let length = choices.length;
    switch (event.key) {
      case "ArrowDown":
        choices[(index + 1) % length]?.focus();
        break;
      case "ArrowUp":
        choices[(index + length - 1) % length]?.focus();
        break;
      case "Home":
        choices[0]?.focus();
        break;
      case "End":
        choices.at(-1)?.focus();
        break;
      case " ":
        choices[index]?.click();
        break;
      case "Escape":
        dismiss();
        break;
      case "Tab":
        dismiss();
        return;
      default:
        return;
    }
    event.preventDefault();
  }

  return (
    <div className="soundx-main-collection__sort">
      <Button
        ref={trigger}
        disabled={!options?.length}
        fullWidth
        variant="outlined"
        popoverTarget={options?.length ? menuId : undefined}
        aria-haspopup={options?.length ? "menu" : undefined}
        aria-label={triggerLabel}
        title={triggerLabel}
        onKeyDown={(event) => {
          if (!options?.length || !["ArrowDown", "ArrowUp"].includes(event.key))
            return;
          event.preventDefault();
          if (!menu.current?.matches(":popover-open"))
            event.currentTarget.click();
          focusChoice(event.key === "ArrowUp" ? "last" : "first");
        }}
        className="min-h-[49px] min-w-0 justify-between! bg-background! px-4! py-1! text-left text-text-main! inset-ring-border-subtle! transition-none! disabled:opacity-100"
      >
        <span className="soundx-main-collection__sort-label">
          {triggerLabel}
        </span>
        <Icon name="chevron-up" size={20} className="shrink-0 rotate-180" />
      </Button>
      {options?.length ? (
        <div
          ref={menu}
          id={menuId}
          popover="auto"
          className="soundx-main-collection__sort-menu"
          role="menu"
          aria-label={sortLabel}
          onKeyDown={onMenuKey}
          onBeforeToggle={(event) => {
            event.currentTarget.inert = event.newState === "closed";
          }}
          onToggle={(event) => {
            if (event.newState !== "open") return;
            place();
            if (!event.currentTarget.contains(document.activeElement)) {
              focusChoice("selected");
            }
          }}
        >
          {options.map(({ label, href, selected }) => (
            <Link
              key={label}
              href={href}
              role="menuitemradio"
              aria-checked={selected}
              prefetch={false}
              scroll={false}
              onNavigate={(event) => {
                pagination?.cancel();
                restoreFocusAt = href === sourceHref ? undefined : href;
                dismiss();
                if (pagination?.navigate) {
                  event.preventDefault();
                  pagination.navigate(href);
                }
              }}
              className={cn(
                "flex items-center justify-between gap-2",
                selected && "font-medium",
              )}
            >
              {t(`mainCollection.${label}`)}
              {selected && <Icon name="check" size={16} className="shrink-0" />}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
