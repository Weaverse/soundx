"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import Image from "next/image";
import {
  type FormEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import type {
  MarketApplyResponse,
  MarketCountry,
  MarketSnapshot,
} from "@/lib/storefront/market-selection";
import {
  useCartActions,
  useCartMarketMismatch,
  useCartUpdatesPending,
} from "@/lib/storefront/shopify/cart-client";
import {
  carryMarketCartAdjustments,
  useMarket,
  useMarketChange,
} from "./market-provider";
import "./market-picker.css";

const FLAG_FILES = { US: "/icons/flags/us.svg", VN: "/icons/flags/vn.svg" };

type Props = { appearance: "header" | "footer"; label?: string };

function Flag({ code }: { code: string }) {
  let src = FLAG_FILES[code as keyof typeof FLAG_FILES];
  return (
    <span className="soundx-market-flag" aria-hidden="true">
      {src ? <Image src={src} width={24} height={18} alt="" /> : code}
    </span>
  );
}

function currencyLabel(country: MarketCountry) {
  return country.symbol && country.symbol !== country.currency
    ? `(${country.currency} ${country.symbol})`
    : `(${country.currency})`;
}

function placePanel(panel: HTMLElement, trigger: HTMLElement, footer: boolean) {
  let viewport = visualViewport;
  let left = viewport?.offsetLeft ?? 0;
  let top = viewport?.offsetTop ?? 0;
  let width = viewport?.width ?? document.documentElement.clientWidth;
  let height = viewport?.height ?? document.documentElement.clientHeight;
  let right = left + width;
  let bottom = top + height;
  let anchor = trigger.getBoundingClientRect();
  let above = anchor.top - top - 24;
  let below = bottom - anchor.bottom - 24;
  panel.style.width = `${Math.min(360, width - 32)}px`;
  panel.style.maxHeight = `${height - 32}px`;
  let flip = below < panel.offsetHeight && above > below;
  let space = flip ? above : below;
  if (space >= 256) panel.style.maxHeight = `${space}px`;
  panel.style.top = `${Math.max(
    top + 16,
    Math.min(
      flip ? anchor.top - 8 - panel.offsetHeight : anchor.bottom + 8,
      bottom - 16 - panel.offsetHeight,
    ),
  )}px`;
  panel.style.left = `${Math.max(
    left + 16,
    Math.min(
      footer ? anchor.left : anchor.right - panel.offsetWidth,
      right - panel.offsetWidth - 16,
    ),
  )}px`;
  panel.style.setProperty("--market-enter-offset", flip ? "4px" : "-4px");
}

function MarketControl({
  appearance,
  label,
  market,
  current,
}: Props & { market: MarketSnapshot; current: MarketCountry }) {
  let { t } = useTranslation();
  let id = useId();
  let trigger = useRef<HTMLButtonElement>(null);
  let panel = useRef<HTMLDivElement>(null);
  let search = useRef<HTMLInputElement>(null);
  let content = useRef<HTMLFormElement>(null);
  let pointerType = useRef("");
  let touchOpen = useRef(false);
  let [open, setOpen] = useState(false);
  let [visited, setVisited] = useState(false);
  let [country, setCountry] = useState(current);
  let [language, setLanguage] = useState(market.applied.language);
  let [query, setQuery] = useState("");
  let { pending, setPending } = useMarketChange();
  let cartPending = useCartUpdatesPending();
  let cartMismatch = useCartMarketMismatch();
  let { refresh } = useCartActions();
  let [error, setError] = useState<"market.error" | "market.cartError">();
  let footer = appearance === "footer";
  let languageName = current.languages.find(
    ({ code }) => code === market.applied.language,
  )?.name;
  let choices = !query.trim()
    ? market.countries
    : market.countries.filter(({ name, code }) => {
        let term = query.trim().toLowerCase();
        return name.toLowerCase().includes(term) || code.toLowerCase() === term;
      });

  useLayoutEffect(() => {
    if (!open || !panel.current || !trigger.current) return;
    let popup = panel.current;
    let button = trigger.current;
    let reposition = () => placePanel(popup, button, footer);
    reposition();
    if (touchOpen.current) popup.focus({ preventScroll: true });
    else search.current?.focus({ preventScroll: true });
    let resize = new ResizeObserver(reposition);
    if (content.current) resize.observe(content.current);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition);
    visualViewport?.addEventListener("resize", reposition);
    visualViewport?.addEventListener("scroll", reposition);
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition);
      visualViewport?.removeEventListener("resize", reposition);
      visualViewport?.removeEventListener("scroll", reposition);
    };
  }, [footer, open]);

  function dismiss() {
    panel.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
  }

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || cartPending) return;
    setPending(true);
    setError(undefined);
    let failure: typeof error = "market.error";
    try {
      let response = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country: country.code,
          language,
          href: location.pathname + location.search + location.hash,
        }),
      });
      if (response.ok) {
        let { href, cartAdjustments }: MarketApplyResponse =
          await response.json();
        carryMarketCartAdjustments(
          new URLSearchParams({ country: country.code, language }).toString(),
          cartAdjustments,
        );
        location.assign(href);
        return;
      }
      if (response.status === 409) failure = "market.cartError";
    } catch {
      // Keep the draft available for another attempt.
    }
    refresh();
    setError(failure);
    setPending(false);
  }

  return (
    <div className={cn("min-w-0 max-w-full", footer && "lg:hidden")}>
      <button
        ref={trigger}
        type="button"
        data-market-trigger={appearance}
        onPointerDown={(event) => {
          pointerType.current = event.pointerType;
        }}
        onClick={(event) => {
          touchOpen.current =
            event.detail > 0 && pointerType.current === "touch";
        }}
        className={cn(
          "soundx-market-trigger",
          footer
            ? "text-ui-sm-semibold text-text-main"
            : "text-ui-base-medium text-header-text",
        )}
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        aria-label={[
          label || t("market.trigger"),
          current.name,
          current.currency,
          languageName,
        ]
          .filter(Boolean)
          .join(", ")}
      >
        <Flag code={current.code} />
        <span className="flex min-w-0 gap-1">
          {footer && <span className="truncate">{current.name}</span>}
          <span className="shrink-0 whitespace-nowrap">
            {currencyLabel(current)}
          </span>
        </span>
        <Icon name="chevron-up" size={16} className="soundx-market-chevron" />
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        data-market-panel={appearance}
        role="dialog"
        tabIndex={-1}
        aria-labelledby={`${id}-title`}
        className="soundx-market-panel"
        inert={!open}
        onToggle={(event) => {
          let showing = event.currentTarget.matches(":popover-open");
          if (showing) {
            setCountry(current);
            setLanguage(market.applied.language);
            setQuery("");
            setError(undefined);
            setVisited(true);
          }
          setOpen(showing);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            if (!pending) dismiss();
          }
        }}
      >
        {visited && (
          <form
            ref={content}
            className="grid gap-2"
            onSubmit={apply}
            aria-busy={pending}
          >
            <h2 id={`${id}-title`} className="text-emphasis">
              {t("market.title")}
            </h2>
            <Input
              ref={search}
              variant="search"
              type="search"
              aria-label={t("market.search")}
              placeholder={t("market.search")}
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
            />
            <fieldset className="soundx-market-countries" disabled={pending}>
              <legend className="sr-only">{t("market.country")}</legend>
              {choices.length ? (
                choices.map((option) => (
                  <label key={option.code} className="soundx-market-option">
                    <input
                      type="radio"
                      name="country"
                      className="sr-only"
                      checked={option.code === country.code}
                      onChange={() => {
                        setCountry(option);
                        if (
                          !option.languages.some(
                            ({ code }) => code === language,
                          )
                        )
                          setLanguage(option.defaultLanguage);
                      }}
                    />
                    <Flag code={option.code} />
                    <span className="min-w-0 flex-1 wrap-break-word">
                      {option.name} {currencyLabel(option)}
                    </span>
                    {option.code === country.code && (
                      <Icon name="check" size={16} />
                    )}
                  </label>
                ))
              ) : (
                <p className="p-2" role="status">
                  {t("market.noCountries")}
                </p>
              )}
            </fieldset>
            <div className="grid gap-1">
              <label
                className="text-ui-base-medium"
                htmlFor={
                  country.languages.length > 1 ? `${id}-language` : undefined
                }
              >
                {t("market.language")}
              </label>
              {country.languages.length > 1 ? (
                <select
                  id={`${id}-language`}
                  value={language}
                  disabled={pending}
                  onChange={(event) => setLanguage(event.currentTarget.value)}
                  className="rounded-sm border border-border-subtle bg-background p-2"
                >
                  {country.languages.map(({ code, name }) => (
                    <option value={code} key={code}>
                      {name}
                    </option>
                  ))}
                </select>
              ) : (
                <p>{country.languages[0]?.name}</p>
              )}
            </div>
            {error && <p role="alert">{t(error)}</p>}
            <div className="soundx-market-actions flex flex-wrap justify-end gap-2">
              <Button
                size="sm"
                variant="outlined"
                onClick={dismiss}
                disabled={pending}
              >
                {t("market.cancel")}
              </Button>
              <Button
                size="sm"
                type="submit"
                disabled={
                  pending ||
                  cartPending ||
                  (!cartMismatch &&
                    country.code === current.code &&
                    language === market.applied.language)
                }
              >
                {t(pending ? "market.applying" : "market.apply")}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function MarketPicker(props: Props) {
  let market = useMarket();
  let current = market?.countries.find(
    ({ code }) => code === market.applied.country,
  );
  if (!market || !current) return null;
  return (
    <MarketControl
      key={`${current.code}-${market.applied.language}`}
      {...props}
      market={market}
      current={current}
    />
  );
}
