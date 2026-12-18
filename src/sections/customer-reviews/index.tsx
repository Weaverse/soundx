"use client";

import {
  useTranslation,
  useWeaverse,
  type WeaverseNextRequestInfo,
} from "@weaverse/hydrogen/next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  type Ref,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  type ProductReviewsContext,
  type ProductReviewsResult,
  REVIEW_PAGE_PARAM,
  type ReviewSummary,
} from "@/lib/storefront/reviews/product-reviews-types";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { useProductReviews } from "./context";
import { ReviewForm } from "./review-form";
import { CUSTOMER_REVIEWS_DEFAULTS } from "./schema";
import { RatingStar, RatingStars } from "./stars";
import "./reviews.css";

const HISTOGRAM_LEVELS = [5, 4, 3, 2, 1] as const;

type ReviewRefresh = {
  source: ProductReviewsResult;
  urlKey: string;
  data?: Ready;
  afterSubmit: boolean;
  scrollY: number;
  status: "loading" | "ready" | "error";
};

type Ready = Extract<ProductReviewsResult, { status: "ready" }>;
type Settings = typeof CUSTOMER_REVIEWS_DEFAULTS;
type Props = WeaverseElementProps &
  Partial<Settings> & { ref?: Ref<HTMLElement> };

export default function CustomerReviews({
  heading = CUSTOMER_REVIEWS_DEFAULTS.heading,
  headingLevel = CUSTOMER_REVIEWS_DEFAULTS.headingLevel,
  description = CUSTOMER_REVIEWS_DEFAULTS.description,
  showWriteReview = CUSTOMER_REVIEWS_DEFAULTS.showWriteReview,
  className,
  ref,
  ...rest
}: Props) {
  let productReviews = useProductReviews();
  let headingId = useId();
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h5 md:text-heading-h4",
  );

  if (!productReviews || productReviews.result.status === "unconfigured")
    return null;

  return (
    <section
      {...elementAttributes(rest)}
      aria-labelledby={heading ? headingId : undefined}
      className={cn("soundx-reviews", className)}
      ref={ref}
    >
      <div className="soundx-reviews__layout">
        {(heading || description) && (
          <header className="soundx-reviews__heading">
            {heading && (
              <Heading
                className={cn("font-heading", typography)}
                id={headingId}
              >
                {heading}
              </Heading>
            )}
            {description && <p>{description}</p>}
          </header>
        )}
        <ReviewBody
          key={productReviews.handle}
          context={productReviews}
          showWriteReview={showWriteReview}
        />
      </div>
    </section>
  );
}

function ReviewBody({
  context,
  showWriteReview,
}: {
  context: ProductReviewsContext;
  showWriteReview: boolean;
}) {
  let { result, canSubmit, preview, handle, configured } = context;
  let { t, number } = useReviewFormat();
  let router = useRouter();
  let pathname = usePathname();
  let searchParams = useSearchParams();
  let urlKey = `${pathname}?${searchParams}`;
  let panelId = useId();
  let trigger = useRef<HTMLButtonElement>(null);
  let activeRead = useRef<{ controller: AbortController; urlKey: string }>(
    null,
  );
  let [lastReady, setLastReady] = useState<Ready>();
  let [open, setOpen] = useState(false);
  let [confirmation, setConfirmation] = useState<
    "accepted" | "uncertain" | "preview"
  >();
  let [pending, startTransition] = useTransition();
  let [refresh, setRefresh] = useState<ReviewRefresh>();

  let currentRead =
    refresh?.source === result && refresh.urlKey === urlKey
      ? refresh
      : undefined;
  let ready =
    currentRead?.data ?? (result.status === "ready" ? result : undefined);
  if (ready && ready !== lastReady) setLastReady(ready);
  let visible = ready ?? lastReady;
  let showForm = open && showWriteReview;
  let refreshing = currentRead?.status === "loading";
  let unavailable =
    currentRead?.status === "error" ||
    (!currentRead?.data && result.status === "unavailable");

  useEffect(
    () => () => {
      let read = activeRead.current;
      if (read?.urlKey === urlKey) read.controller.abort();
    },
    [urlKey],
  );

  // Preserve the viewport even if replacing the list or removing an error
  // would normally cause scroll anchoring to move it.
  useLayoutEffect(() => {
    if (currentRead)
      window.scrollTo({ top: currentRead.scrollY, behavior: "instant" });
  }, [currentRead]);

  async function refreshReviews(afterSubmit = false) {
    let read = activeRead.current;
    if (
      !afterSubmit &&
      read?.urlKey === urlKey &&
      !read.controller.signal.aborted
    )
      return;
    read?.controller.abort();
    let controller = new AbortController();
    activeRead.current = { controller, urlKey };
    let query = new URLSearchParams();
    for (let name of [REVIEW_PAGE_PARAM, "country", "language"]) {
      let value = searchParams.get(name);
      if (value !== null) query.set(name, value);
    }
    let previous = currentRead?.data;
    function updateRead(status: ReviewRefresh["status"], data?: Ready) {
      if (!controller.signal.aborted)
        setRefresh({
          source: result,
          urlKey,
          data,
          afterSubmit,
          status,
          scrollY: window.scrollY,
        });
    }
    updateRead("loading", previous);
    try {
      let response = await fetch(
        `/api/product-reviews/${encodeURIComponent(handle)}?${query}`,
        {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        },
      );
      if (!response.ok) throw new Error("Review read failed.");
      let data: ProductReviewsResult = await response.json();
      if (data.status !== "ready") throw new Error("Review data unavailable.");
      updateRead("ready", data);
    } catch {
      updateRead("error", previous);
    } finally {
      if (activeRead.current?.controller === controller)
        activeRead.current = null;
    }
  }

  function goToPage(page: number) {
    if (
      pending ||
      refreshing ||
      !visible ||
      page < 1 ||
      page > visible.totalPages ||
      page === visible.page
    )
      return;
    let query = new URLSearchParams(searchParams.toString());
    if (page === 1) query.delete(REVIEW_PAGE_PARAM);
    else query.set(REVIEW_PAGE_PARAM, String(page));
    let suffix = query.toString();
    startTransition(() => {
      router.push(
        `${pathname}${suffix ? `?${suffix}` : ""}${window.location.hash}`,
        { scroll: false },
      );
    });
  }

  function closeForm(preventScroll = false) {
    setOpen(false);
    trigger.current?.focus({ preventScroll });
  }

  return (
    <>
      {preview && configured === false && (
        <p className="soundx-reviews__notice">
          {t("customerReviews.configurationMissing")}
        </p>
      )}
      {visible && (
        <div className="soundx-reviews__overview">
          <Summary summary={visible.summary} />
          {showWriteReview && (
            <Button
              ref={trigger}
              className="soundx-reviews__write"
              aria-expanded={showForm}
              aria-controls={panelId}
              onClick={() => {
                setConfirmation(undefined);
                setOpen(true);
              }}
            >
              {t(
                visible.summary.total === 0 && !showForm
                  ? "customerReviews.writeFirstReview"
                  : "customerReviews.writeReview",
              )}
            </Button>
          )}
        </div>
      )}
      <div id={panelId} className="soundx-reviews__panel">
        <p
          role="status"
          className={cn("soundx-reviews__notice", !confirmation && "sr-only")}
        >
          {confirmation && t(`customerReviews.${confirmation}`)}
        </p>
        <p role="status" className="sr-only">
          {pending || refreshing
            ? t("customerReviews.loading")
            : !showForm && visible && visible.summary.total > 0 && !unavailable
              ? t("customerReviews.page", { page: number.format(visible.page) })
              : null}
        </p>
        {showForm && visible ? (
          <ReviewForm
            canSubmit={canSubmit}
            preview={preview}
            handle={handle}
            onCancel={() => closeForm()}
            onComplete={(status) => {
              setConfirmation(status);
              closeForm(status !== "preview");
              if (status !== "preview") void refreshReviews(true);
            }}
          />
        ) : visible ? (
          visible.summary.total === 0 ? (
            <p className="soundx-reviews__empty">
              {t("customerReviews.empty")}
            </p>
          ) : (
            <ReviewList
              data={visible}
              pending={pending || refreshing}
              onPage={goToPage}
            />
          )
        ) : null}
        {unavailable && (
          <div className="soundx-reviews__notice">
            <p role="alert">
              {t(
                currentRead?.afterSubmit
                  ? "customerReviews.refreshUnavailable"
                  : "customerReviews.unavailable",
              )}
            </p>
            {!currentRead?.afterSubmit && (
              <Button
                variant="outlined"
                size="sm"
                aria-disabled={pending || refreshing || undefined}
                onClick={() => {
                  if (!pending) void refreshReviews();
                }}
              >
                {t("customerReviews.retry")}
              </Button>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function useReviewFormat() {
  let runtime = useWeaverse() as
    | { requestInfo?: WeaverseNextRequestInfo }
    | undefined;
  let {
    locale,
    language = "EN",
    country = "US",
  } = runtime?.requestInfo?.i18n ?? {};
  let tag = language.toLowerCase().replaceAll("_", "-");
  locale ||= tag.includes("-") ? tag : `${tag}-${country}`;
  let { t } = useTranslation();
  return { locale, t, number: new Intl.NumberFormat(locale) };
}

function Summary({ summary }: { summary: ReviewSummary }) {
  let { locale, t, number } = useReviewFormat();
  let { average, total, counts } = summary;
  let averageText = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(average);

  return (
    <>
      <div className="soundx-reviews__average">
        <RatingStars value={average} size={28} />
        <p className="font-heading text-heading-h6 md:text-heading-h5">
          {t("customerReviews.average", { average: averageText })}
        </p>
        <p>
          {t(
            total === 1
              ? "customerReviews.basedOnOne"
              : "customerReviews.basedOn",
            { count: number.format(total) },
          )}
        </p>
      </div>
      <ul className="soundx-reviews__histogram">
        {HISTOGRAM_LEVELS.map((level, index) => {
          let count = counts[index];
          return (
            <li className="soundx-reviews__bar" key={level}>
              <span className="soundx-reviews__bar-level">
                <span aria-hidden="true">{number.format(level)}</span>
                <RatingStar size={12} fill={1} />
                <span className="sr-only">
                  {t(
                    level === 1
                      ? "customerReviews.starOne"
                      : "customerReviews.star",
                    { count: number.format(level) },
                  )}
                </span>
              </span>
              <span className="soundx-reviews__bar-track" aria-hidden="true">
                <span
                  style={{ width: `${total ? (100 * count) / total : 0}%` }}
                />
              </span>
              <span>
                {t(
                  count === 1
                    ? "customerReviews.countOne"
                    : "customerReviews.count",
                  { count: number.format(count) },
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ReviewList({
  data,
  pending,
  onPage,
}: {
  data: Ready;
  pending: boolean;
  onPage: (page: number) => void;
}) {
  let { locale, t, number } = useReviewFormat();
  let dateFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  let timeFormat = new Intl.DateTimeFormat(locale, {
    timeStyle: "short",
    timeZone: "UTC",
  });
  let { page, totalPages } = data;
  let firstPage = Math.max(1, Math.min(page - 1, totalPages - 2));
  let pages = Array.from(
    { length: Math.min(totalPages, 3) },
    (_, index) => firstPage + index,
  );

  return (
    <>
      <ul className="soundx-reviews__list" aria-busy={pending}>
        {data.reviews.map(({ id, name, rating, body, createdAt }) => (
          <li className="soundx-reviews__row" key={id}>
            <div className="soundx-reviews__reviewer">
              <RatingStars value={rating} size={16} />
              <span className="sr-only">
                {t(
                  rating === 1
                    ? "customerReviews.starOne"
                    : "customerReviews.star",
                  { count: number.format(rating) },
                )}
              </span>
              <p className="text-ui-base-medium">{name}</p>
            </div>
            <div className="soundx-reviews__message">
              <p>{body}</p>
              {createdAt && !Number.isNaN(Date.parse(createdAt)) && (
                <time dateTime={createdAt}>
                  {t("customerReviews.date", {
                    date: dateFormat.format(new Date(createdAt)),
                    time: timeFormat.format(new Date(createdAt)),
                  })}
                </time>
              )}
            </div>
          </li>
        ))}
      </ul>
      {totalPages > 1 && (
        <nav
          className="soundx-reviews__pagination"
          aria-label={t("customerReviews.pagination")}
        >
          <Button
            aria-label={t("customerReviews.previous")}
            variant="outlined"
            size="icon"
            disabled={page === 1}
            aria-disabled={pending || undefined}
            onClick={() => onPage(page - 1)}
          >
            <Icon name="caret-right" size={24} className="rotate-180" />
          </Button>
          {pages.map((value) => (
            <Button
              key={value}
              variant={value === page ? "primary" : "outlined"}
              size="icon"
              aria-label={t("customerReviews.page", {
                page: number.format(value),
              })}
              aria-current={value === page ? "page" : undefined}
              aria-disabled={pending || value === page || undefined}
              onClick={() => onPage(value)}
            >
              {number.format(value)}
            </Button>
          ))}
          <Button
            aria-label={t("customerReviews.next")}
            variant="outlined"
            size="icon"
            disabled={page === totalPages}
            aria-disabled={pending || undefined}
            onClick={() => onPage(page + 1)}
          >
            <Icon name="caret-right" size={24} />
          </Button>
        </nav>
      )}
    </>
  );
}

export { schema } from "./schema";
