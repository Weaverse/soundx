"use client";

import { getPredictiveSearchItemUrl } from "@shopify/hydrogen";
import {
  PredictiveSearchProvider,
  usePredictiveSearch,
  usePredictiveSearchActions,
} from "@shopify/hydrogen/react";
import { useTranslation } from "@weaverse/hydrogen/next";
import Link from "@/components/storefront-link";
import { usePathname, useRouter } from "next/navigation";
import {
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  useTransition,
} from "react";

import { useMarketParams } from "@/components/market/market-provider";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchSpinner } from "@/components/ui/search-spinner";
import { withStorefrontLocale } from "@/lib/storefront/locale-href";
import {
  fetchPredictiveSuggestions,
  searchResourceHref,
} from "@/lib/storefront/search";
import type { SearchSuggestions } from "@/lib/storefront/shopify/predictive-search";
import { SHOPIFY_ROUTE_TEMPLATES } from "@/lib/storefront/shopify/route-templates";
import { SearchProduct } from "./search-product";
import "./search-drawer.css";

export type SearchDrawerHandle = {
  open: (opener: HTMLAnchorElement) => boolean;
};

type SearchDrawerProps = {
  id: string;
  keywords: string[];
  studioParams: [string, string][];
  ref: Ref<SearchDrawerHandle>;
};

function SearchGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="search-group">
      <h3>{title}</h3>
      <ul>{children}</ul>
    </section>
  );
}

function SearchSuggestionText({ text, term }: { text: string; term: string }) {
  if (text.slice(0, term.length).toLowerCase() !== term.toLowerCase())
    return text;
  return (
    <>
      <span className="font-semibold">{text.slice(0, term.length)}</span>
      {text.slice(term.length)}
    </>
  );
}

function Suggestions({
  term,
  state,
  onRetry,
  studioParams,
  onNavigate,
  onNativeNavigate,
  onProductNavigate,
  isSearchPage,
}: {
  term: string;
  state: ReturnType<typeof usePredictiveSearch<SearchSuggestions>>;
  onRetry: () => void;
  studioParams: [string, string][];
  onNavigate: (href: string) => void;
  onNativeNavigate: (event: MouseEvent<HTMLAnchorElement>) => void;
  onProductNavigate: (href: string) => void;
  isSearchPage: boolean;
}) {
  let { t } = useTranslation();
  let marketParams = useMarketParams();

  if (state.status === "idle") return null;
  if (state.status === "loading")
    return state.term === term ? (
      <p role="status">{t("search.loading")}</p>
    ) : null;
  if (state.status === "error" || state.result.term !== term) {
    return (
      <div className="space-y-2">
        <p role="alert">{t("search.suggestionsError")}</p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t("errors.retry")}
        </Button>
      </div>
    );
  }

  let { queries, products, collections } = state.result.items;
  // Shopify includes Page results in its response. SoundX has no Page destination.
  if (!queries.length && !products.length && !collections.length) {
    return <p role="status">{t("search.empty")}</p>;
  }

  return (
    <>
      {queries.length > 0 && (
        <SearchGroup title={t("search.suggested")}>
          {queries.slice(0, 3).map((item) => {
            let href = getPredictiveSearchItemUrl(item, {
              routes: SHOPIFY_ROUTE_TEMPLATES,
            });
            if (studioParams.length)
              href += `&${new URLSearchParams(studioParams)}`;
            href = withStorefrontLocale(href, marketParams);
            let text = <SearchSuggestionText text={item.text} term={term} />;
            return (
              <li key={item.text}>
                {isSearchPage ? (
                  <Link
                    className="search-text-result"
                    href={href}
                    prefetch={false}
                    onNavigate={(event) => {
                      event.preventDefault();
                      onNavigate(href);
                    }}
                  >
                    {text}
                  </Link>
                ) : (
                  <a
                    className="search-text-result"
                    href={href}
                    onClick={onNativeNavigate}
                  >
                    {text}
                  </a>
                )}
              </li>
            );
          })}
        </SearchGroup>
      )}
      {products.length > 0 && (
        <SearchGroup title={t("search.products")}>
          {products.slice(0, 5).map((item) => {
            let variant = item.selectedOrFirstAvailableVariant;
            let href = searchResourceHref(item, term);
            return (
              <li key={item.id}>
                <SearchProduct
                  title={item.title}
                  href={href}
                  image={variant?.image ?? item.featuredImage}
                  price={variant?.price}
                  onNavigate={href ? () => onProductNavigate(href) : undefined}
                />
              </li>
            );
          })}
        </SearchGroup>
      )}
      {collections.length > 0 && (
        <SearchGroup title={t("search.collections")}>
          {collections.slice(0, 3).map((item) => {
            let href = searchResourceHref(item, term);
            return (
              <li key={item.id}>
                <a
                  className="search-text-result"
                  href={href && withStorefrontLocale(href, marketParams)}
                >
                  {item.title}
                </a>
              </li>
            );
          })}
        </SearchGroup>
      )}
    </>
  );
}

function isBackdrop(event: PointerEvent<HTMLDialogElement>) {
  if (event.currentTarget !== event.target) return false;
  let { left, right, top, bottom } =
    event.currentTarget.getBoundingClientRect();
  return (
    event.clientX < left ||
    event.clientX >= right ||
    event.clientY < top ||
    event.clientY >= bottom
  );
}

function SearchDialog({ id, keywords, studioParams, ref }: SearchDrawerProps) {
  let { t } = useTranslation();
  let pathname = usePathname();
  let isSearchPage = pathname === "/search" && studioParams.length > 0;
  let router = useRouter();
  let { search, clear } = usePredictiveSearchActions();
  let formParams = [...studioParams, ...useMarketParams()];
  let state = usePredictiveSearch<SearchSuggestions>();
  let [value, setValue] = useState("");
  let [opening, setOpening] = useState<"native" | "studio">();
  let [studioPending, startStudioTransition] = useTransition();
  let openingRef = useRef(false);
  let [snapshot, setSnapshot] = useState<typeof state>();
  let [destination, setDestination] = useState<{
    pathname: string;
    opener: HTMLAnchorElement | null;
  }>();
  let dialogRef = useRef<HTMLDialogElement>(null);
  let inputRef = useRef<HTMLInputElement>(null);
  let openerRef = useRef<HTMLAnchorElement>(null);
  let composing = useRef(false);
  let closeTimer = useRef<number>(undefined);
  let backdropPointer = useRef<number | null>(null);
  let term = value.trim();

  useImperativeHandle(
    ref,
    () => ({
      open(opener) {
        let dialog = dialogRef.current;
        if (!dialog || typeof dialog.showModal !== "function") return false;
        if (dialog.open) return true;
        openerRef.current = opener;
        dialog.showModal();
        inputRef.current?.focus({ preventScroll: true });
        return true;
      },
    }),
    [],
  );

  useEffect(() => {
    // A full navigation can freeze this persistent layout in the back/forward cache.
    function resetOnPageHide() {
      openerRef.current = null;
      openingRef.current = false;
      setOpening(undefined);
      window.clearTimeout(closeTimer.current);
      dialogRef.current?.close();
      dialogRef.current?.removeAttribute("data-closing");
      clear();
      setValue("");
      setSnapshot(undefined);
      composing.current = false;
      backdropPointer.current = null;
    }
    function resetOnRestore(event: PageTransitionEvent) {
      if (event.persisted) resetOnPageHide();
    }
    window.addEventListener("pagehide", resetOnPageHide);
    window.addEventListener("pageshow", resetOnRestore);
    return () => {
      window.removeEventListener("pagehide", resetOnPageHide);
      window.removeEventListener("pageshow", resetOnRestore);
      window.clearTimeout(closeTimer.current);
    };
  }, [clear]);

  function resetDialog() {
    window.clearTimeout(closeTimer.current);
    let dialog = dialogRef.current;
    dialog?.close();
    dialog?.removeAttribute("data-closing");
    openerRef.current?.focus({ preventScroll: true });
    openerRef.current = null;
    backdropPointer.current = null;
    composing.current = false;
    clear();
    setValue("");
    setSnapshot(undefined);
  }

  let finishStudioNavigation = useEffectEvent(() => {
    openingRef.current = false;
    setOpening(undefined);
    resetDialog();
  });

  useEffect(() => {
    if (opening === "studio" && !studioPending) finishStudioNavigation();
  }, [opening, studioPending]);

  useEffect(() => {
    if (!destination || destination.pathname !== pathname) return;
    function focusProduct() {
      let main = document.querySelector<HTMLElement>("main[data-product-path]");
      if (main?.dataset.productPath !== pathname) return false;
      if (
        document.activeElement === document.body ||
        document.activeElement === destination?.opener
      )
        main.focus({ preventScroll: true });
      setDestination(undefined);
      return true;
    }
    if (focusProduct()) return;
    // The URL may commit while Next is still streaming the product page.
    let observer = new MutationObserver(() => {
      if (focusProduct()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [destination, pathname]);

  function navigateToProduct(href: string) {
    setDestination({
      pathname: new URL(href, location.href).pathname,
      opener: openerRef.current,
    });
    resetDialog();
  }

  function beginOpening(mode: "native" | "studio") {
    if (openingRef.current) return false;
    openingRef.current = true;
    setOpening(mode);
    return true;
  }

  function navigateInStudio(href: string, scroll: boolean) {
    if (!beginOpening("studio")) return;
    startStudioTransition(() => router.push(href, { scroll }));
  }

  function openNativeSuggestion(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    if (!beginOpening("native")) event.preventDefault();
  }

  function dismiss() {
    let dialog = dialogRef.current;
    if (!dialog?.open || dialog.hasAttribute("data-closing")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      resetDialog();
      return;
    }
    setSnapshot(state);
    dialog.setAttribute("data-closing", "");
    clear();
    closeTimer.current = window.setTimeout(resetDialog, 250);
  }

  function updateTerm(next: string) {
    if (dialogRef.current?.hasAttribute("data-closing")) return;
    setValue(next);
    search(next);
  }

  return (
    <dialog
      id={id}
      ref={dialogRef}
      className="search-drawer"
      aria-labelledby={`${id}-title`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !composing.current) {
          // A native search input otherwise consumes Escape to clear itself.
          event.preventDefault();
          dismiss();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!composing.current) dismiss();
      }}
      onAnimationEnd={(event) => {
        if (
          event.target === event.currentTarget &&
          event.animationName === "soundx-search-close"
        )
          resetDialog();
      }}
      onPointerDown={(event) => {
        backdropPointer.current =
          event.button === 0 && isBackdrop(event) ? event.pointerId : null;
      }}
      onPointerUp={(event) => {
        if (backdropPointer.current !== event.pointerId || !isBackdrop(event)) {
          backdropPointer.current = null;
        }
      }}
      onClick={(event) => {
        if (
          backdropPointer.current !== null &&
          event.currentTarget === event.target
        ) {
          dismiss();
        }
        backdropPointer.current = null;
      }}
      onPointerCancel={() => {
        backdropPointer.current = null;
      }}
    >
      <search className="block h-full">
        <form
          className="search-drawer-form"
          inert={Boolean(snapshot)}
          action="/search"
          method="get"
          autoComplete="off"
          onSubmit={(event) => {
            if (
              composing.current ||
              dialogRef.current?.hasAttribute("data-closing")
            ) {
              event.preventDefault();
              return;
            }
            if (isSearchPage) {
              event.preventDefault();
              let query = new URLSearchParams([["q", value], ...formParams]);
              navigateInStudio(`/search?${query}`, false);
            } else if (!beginOpening("native")) {
              event.preventDefault();
            }
          }}
        >
          {formParams.map(([name, value], index) => (
            <input
              key={
                // biome-ignore lint/suspicious/noArrayIndexKey: Preserve repeated Studio parameters.
                `${name}-${index}`
              }
              type="hidden"
              name={name}
              value={value}
            />
          ))}
          <div className="search-drawer-topbar">
            <h2 id={`${id}-title`} className="text-heading-h6">
              {t("search.title")}
            </h2>
            <Button
              size="icon"
              variant="outlined"
              withBorder={false}
              className="search-drawer-close"
              aria-label={t("search.close")}
              onClick={dismiss}
            >
              <Icon name="x" size={24} />
            </Button>
          </div>
          <div className="search-drawer-field">
            <label className="sr-only" htmlFor={`${id}-input`}>
              {t("search.inputLabel")}
            </label>
            <Input
              id={`${id}-input`}
              ref={inputRef}
              name="q"
              variant="search"
              value={value}
              className="search-drawer-input"
              inputClassName="font-body text-body-semibold text-text-main"
              placeholder={t("search.placeholder")}
              onInput={(event) => updateTerm(event.currentTarget.value)}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={() => {
                composing.current = false;
              }}
            />
          </div>
          <div className="search-drawer-list">
            {term ? (
              <Suggestions
                term={term}
                state={snapshot ?? state}
                studioParams={studioParams}
                onNavigate={(href) => navigateInStudio(href, true)}
                onNativeNavigate={openNativeSuggestion}
                onProductNavigate={navigateToProduct}
                isSearchPage={isSearchPage}
                onRetry={() => {
                  inputRef.current?.focus({ preventScroll: true });
                  search(term);
                }}
              />
            ) : keywords.length > 0 ? (
              <SearchGroup title={t("search.popular")}>
                {keywords.map((keyword) => (
                  <li key={keyword}>
                    <button
                      className="search-text-result"
                      type="button"
                      onClick={() => {
                        updateTerm(keyword);
                        inputRef.current?.focus({ preventScroll: true });
                      }}
                    >
                      {keyword}
                    </button>
                  </li>
                ))}
              </SearchGroup>
            ) : null}
          </div>
          <div
            className={term || opening ? "search-drawer-footer" : undefined}
            data-search-opening={opening ? "" : undefined}
            data-blank={!term && opening ? "" : undefined}
          >
            {(term || opening) && (
              <Button
                fullWidth
                type="submit"
                className="search-drawer-submit"
                aria-label={t("search.seeAll")}
                aria-disabled={Boolean(opening) || undefined}
              >
                {opening && <SearchSpinner />}
                <span aria-hidden="true">
                  {t(opening ? "search.openingResults" : "search.seeAll")}
                </span>
              </Button>
            )}
            <span role="status" className="sr-only">
              {opening ? t("search.openingResults") : ""}
            </span>
          </div>
        </form>
      </search>
    </dialog>
  );
}

export function SearchDrawer(props: SearchDrawerProps) {
  let params = useMarketParams();
  return (
    <PredictiveSearchProvider
      predictiveSearchEndpoint={
        params.size
          ? `/api/predictive-search?${params}`
          : "/api/predictive-search"
      }
      debounceInMs={150}
      minTermLength={1}
      fetch={fetchPredictiveSuggestions}
    >
      <SearchDialog {...props} />
    </PredictiveSearchProvider>
  );
}
