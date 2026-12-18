"use client";

import type { CartLine, CartLineCost } from "@shopify/hydrogen";
import { useMarketCartAdjustments } from "@/components/market/market-provider";
import { useTranslation } from "@weaverse/hydrogen/next";
import Link from "@/components/storefront-link";
import {
  type ComponentProps,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  CartLineMotion,
  type useCartLinePresence,
} from "@/components/cart/cart-line-motion";
import { BUTTON_INTERACTION, Button } from "@/components/ui/button";
import { QuantityInput } from "@/components/ui/quantity-input";
import { cn } from "@/lib/cn";
import { useCart, useCartForm } from "@/lib/storefront/shopify/cart-client";
import { tryParseUrl } from "@/lib/url";
import {
  CART_CONTINUE_HREF,
  type CartThemeSettings,
} from "@/lib/weaverse/settings/cart";
import { cartMoney, compareAtPrice } from "./cart-money";

type LinePrice = Pick<
  CartLineCost,
  "amountPerQuantity" | "compareAtAmountPerQuantity" | "totalAmount"
>;

export type CartDisplayLine = {
  id: string;
  quantity: number;
  title: string;
  image?: { url: string; altText?: string | null } | null;
  options?: readonly { name: string; value: string }[];
  cost?: LinePrice;
};

const ROW_CLASS =
  "cart-line-grid cart-line mt-2 border-b border-border-subtle md:mt-2.5";

function moveFocusFromRemovedLine(form: HTMLFormElement) {
  let row = form.closest("li");
  if (!row?.contains(document.activeElement)) return;

  for (let direction of [
    "nextElementSibling",
    "previousElementSibling",
  ] as const) {
    for (let sibling = row[direction]; sibling; sibling = sibling[direction]) {
      if (sibling.hasAttribute("inert")) continue;
      let title = sibling.querySelector<HTMLElement>("[data-cart-line-title]");
      if (title) {
        title.focus({ preventScroll: true });
        return;
      }
    }
  }
  form
    .closest<HTMLElement>("[data-cart-items]")
    ?.focus({ preventScroll: true });
}

function CartLineContent({
  line,
  titleId,
  handle,
  pricesPending = false,
  pending = false,
  message,
  feedbackId,
  quantityProps,
  removeProps,
  drawer = false,
  unavailable = false,
}: {
  line: CartDisplayLine;
  titleId: string;
  handle?: string;
  pricesPending?: boolean;
  pending?: boolean;
  message?: string;
  feedbackId?: string;
  quantityProps?: Partial<ComponentProps<typeof QuantityInput>>;
  removeProps?: ComponentProps<"button">;
  drawer?: boolean;
  unavailable?: boolean;
}) {
  let { t } = useTranslation();
  let { image, title, options, cost } = line;
  let comparison = compareAtPrice(
    cost?.amountPerQuantity,
    cost?.compareAtAmountPerQuantity,
  );

  return (
    <>
      <div className="cart-line-photo relative size-16 overflow-hidden rounded-xs bg-surface-subtle md:size-[100px]">
        {image?.url && (
          // biome-ignore lint/performance/noImgElement: Shopify already supplies a CDN image for this fixed thumbnail.
          <img
            src={image.url}
            alt={image.altText ?? ""}
            width={100}
            height={100}
            className="size-full object-cover"
          />
        )}
      </div>
      <div className="cart-line-product min-w-0 wrap-anywhere">
        <h3
          id={titleId}
          tabIndex={-1}
          data-cart-line-title
          className="font-body text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-primary"
        >
          {handle ? (
            <Link
              href={`/products/${encodeURIComponent(handle)}`}
              className="link-accent-motion rounded-sm hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-primary"
            >
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {!!options?.length && (
          <dl className="mt-1 font-sans text-sm">
            {options.map(({ name, value }) => (
              <div key={name}>
                <dt className="inline">{name}: </dt>
                <dd className="inline">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div
        className="cart-line-price text-sm aria-busy:opacity-50 max-md:text-text-muted md:text-center"
        aria-busy={pricesPending}
        data-cart-unit-price
      >
        <span className="sr-only">{t("cart.price")} </span>
        {comparison && (
          <del className="block text-text-muted whitespace-nowrap">
            {comparison}
          </del>
        )}
        <span className="whitespace-nowrap">
          {cartMoney(cost?.amountPerQuantity)}
        </span>
      </div>
      <div
        className="cart-line-quantity md:flex md:justify-center"
        aria-busy={pending}
        data-cart-quantity
      >
        {unavailable ? (
          <span className="text-sm">
            <span className="sr-only">{t("cart.quantity")}: </span>
            {line.quantity}
          </span>
        ) : (
          <QuantityInput
            {...quantityProps}
            variant={drawer ? "compact" : "default"}
            defaultValue={line.quantity}
            aria-label={t("cart.quantity")}
            aria-invalid={Boolean(message) || undefined}
            aria-describedby={message ? feedbackId : undefined}
            incrementLabel={t("featuredProduct.increase")}
            decrementLabel={t("featuredProduct.decrease")}
            className="cart-quantity-control focus-within:inset-ring-2"
          />
        )}
      </div>
      <div
        className="cart-line-total wrap-anywhere text-right font-semibold aria-busy:opacity-50 md:text-center"
        aria-busy={pricesPending}
        data-cart-line-total
      >
        <span className="sr-only">{t("cart.lineTotal")} </span>
        {cartMoney(cost?.totalAmount)}
      </div>
      <button
        {...removeProps}
        className={cn(
          "cart-line-remove w-fit text-sm text-text-muted underline underline-offset-2 enabled:cursor-pointer enabled:hover:text-text-main enabled:active:text-text-main disabled:cursor-not-allowed md:justify-self-end",
          BUTTON_INTERACTION,
        )}
        aria-label={t("cart.removeProduct", { title })}
        aria-describedby={message || unavailable ? feedbackId : undefined}
      >
        {t("cart.remove")}
      </button>
      {unavailable && !message && (
        <p id={feedbackId} role="status" className="cart-line-feedback text-sm">
          {t("cart.marketUnavailable")}
        </p>
      )}
      {message && (
        <p id={feedbackId} role="alert" className="cart-line-feedback text-sm">
          {message}
        </p>
      )}
    </>
  );
}

function LiveCartLine({
  line,
  cost,
  pricesPending,
  exiting,
  retain,
  finish,
  drawer,
  unavailable,
}: {
  line: CartLine;
  cost: CartLineCost | undefined;
  pricesPending: boolean;
  exiting: boolean;
  retain: (id: string) => void;
  finish: (id: string) => void;
  drawer: boolean;
  unavailable: boolean;
}) {
  let { t } = useTranslation();
  let { formProps, register } = useCartForm();
  let pending = useCart((state) => state.pending.lines.has(line.id));
  let error = useCart((state) => state.errors.lines.get(line.id));
  let feedbackId = useId();
  let titleId = useId();
  let merchandise = line.merchandise;

  return (
    <CartLineMotion exiting={exiting} onExit={() => finish(line.id)}>
      <form
        {...formProps({
          afterSubmit(event) {
            let submitter = event.nativeEvent.submitter;
            if (
              !(submitter instanceof HTMLButtonElement) ||
              submitter.value !== "remove"
            )
              return;
            // Hydrogen has already projected the removal and started its action.
            moveFocusFromRemovedLine(event.currentTarget);
            retain(line.id);
          },
        })}
        data-cart-line={line.id}
        className={ROW_CLASS}
        aria-busy={pending}
        aria-labelledby={titleId}
      >
        <button {...register("set")} />
        <input type="hidden" {...register("lineId", { value: line.id })} />
        <CartLineContent
          line={{
            id: line.id,
            quantity: line.quantity,
            title:
              merchandise?.product?.title ??
              merchandise?.title ??
              t("cart.product"),
            image: merchandise?.image,
            options: merchandise?.selectedOptions?.filter(
              ({ name, value }) =>
                name !== "Title" || value !== "Default Title",
            ),
            cost,
          }}
          titleId={titleId}
          drawer={drawer}
          unavailable={unavailable}
          handle={merchandise?.product?.handle}
          pending={pending}
          pricesPending={pricesPending}
          message={error?.userErrors[0]?.message ?? error?.warnings[0]?.message}
          feedbackId={feedbackId}
          quantityProps={{
            ...register("quantity", {
              value: line.quantity,
              interactive: true,
            }),
            stepperActions: {
              decrease: register("decrease"),
              increase: register("increase"),
            },
            required: true,
          }}
          removeProps={{ ...register("remove"), type: "submit" }}
        />
      </form>
    </CartLineMotion>
  );
}

function SampleCartLine({ line }: { line: CartDisplayLine }) {
  let titleId = useId();

  return (
    <CartLineMotion>
      <div data-cart-line={line.id} className={ROW_CLASS}>
        <CartLineContent
          line={line}
          titleId={titleId}
          quantityProps={{ disabled: true }}
          removeProps={{ type: "button", disabled: true }}
        />
      </div>
    </CartLineMotion>
  );
}

export function PreviewCartItems({
  settings,
  lines,
}: {
  settings: CartThemeSettings;
  lines?: readonly CartDisplayLine[];
}) {
  return (
    <CartItemsPanel settings={settings}>
      {lines?.length
        ? lines.map((line) => <SampleCartLine key={line.id} line={line} />)
        : null}
    </CartItemsPanel>
  );
}

export function CartItems({
  confirmedLines,
  presence,
  pricesPending,
  settings,
  drawer = false,
  suppressEmpty = false,
}: {
  confirmedLines: readonly CartLine[];
  presence: ReturnType<typeof useCartLinePresence<CartLine>>;
  pricesPending: boolean;
  settings: CartThemeSettings;
  drawer?: boolean;
  suppressEmpty?: boolean;
}) {
  let { t } = useTranslation();
  let adjustments = useMarketCartAdjustments();
  let lines = useCart((state) => state.data.lines.nodes);
  let updating = useCart((state) => state.pending.lines.size > 0);
  let errors = useCart((state) => state.errors);
  let [dismissedAt, setDismissedAt] = useState(-1);
  let lineIds = new Set(lines.map(({ id }) => id));
  let orphanedErrors = [...errors.lines].flatMap(([id, group]) =>
    lineIds.has(id) ? [] : [...group.userErrors, ...group.warnings],
  );
  let cartWarnings = errors.cart.warnings.filter(
    ({ code }) =>
      settings.cartEnableDiscountCode === false ||
      !code?.startsWith("DISCOUNT_"),
  );
  let messages = new Set(
    [...errors.cart.userErrors, ...cartWarnings, ...orphanedErrors].map(
      ({ message }) => message,
    ),
  );
  if (errors.network.length) messages.add(t("cart.updateError"));
  let confirmedById = new Map(confirmedLines.map((line) => [line.id, line]));
  let notices = adjustments.filter(
    ({ lineId, quantity, removed }) =>
      removed ||
      (quantity > 0 && confirmedById.get(lineId)?.quantity === quantity),
  );
  return (
    <CartItemsPanel
      settings={settings}
      drawer={drawer}
      updating={updating || suppressEmpty}
      feedback={
        <>
          {notices.length > 0 && (
            <ul role="status" className="mb-4 grid gap-2 text-sm">
              {notices.map(
                ({ lineId, title, variant, handle, quantity, removed }) => (
                  <li key={lineId} className="wrap-anywhere">
                    {removed && handle ? (
                      <Link
                        href={`/products/${encodeURIComponent(handle)}`}
                        className="underline"
                      >
                        {title}
                      </Link>
                    ) : (
                      <strong>{title}</strong>
                    )}
                    {variant && ` · ${variant}`}
                    <p>
                      {removed
                        ? t("cart.marketItemRemoved")
                        : t("cart.marketQuantityReduced", { quantity })}
                    </p>
                  </li>
                ),
              )}
            </ul>
          )}
          {messages.size > 0 && errors.lastUpdatedAt > dismissedAt && (
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div role="alert">
                {[...messages].map((message) => (
                  <p className="wrap-anywhere" key={message}>
                    {message}
                  </p>
                ))}
              </div>
              <button
                type="button"
                className="cursor-pointer underline"
                onClick={() => setDismissedAt(errors.lastUpdatedAt)}
              >
                {t("cart.dismissError")}
              </button>
            </div>
          )}
        </>
      }
    >
      {presence.rows.length > 0
        ? presence.rows.map(({ line, exiting }) => (
            <LiveCartLine
              key={line.id}
              line={line}
              cost={
                confirmedById.get(line.id)?.cost ??
                (exiting ? line.cost : undefined)
              }
              unavailable={confirmedById.get(line.id)?.quantity === 0}
              pricesPending={pricesPending}
              exiting={exiting}
              retain={presence.retain}
              finish={presence.finish}
              drawer={drawer}
            />
          ))
        : null}
    </CartItemsPanel>
  );
}

function CartItemsPanel({
  settings,
  drawer = false,
  updating = false,
  feedback,
  children,
}: {
  settings: CartThemeSettings;
  drawer?: boolean;
  updating?: boolean;
  feedback?: ReactNode;
  children?: ReactNode;
}) {
  let { t } = useTranslation();
  let panel = useRef<HTMLElement>(null);
  let empty = !children && !updating;
  let pageEmpty = empty && !drawer;
  useLayoutEffect(() => {
    if (empty && panel.current === document.activeElement) {
      panel.current
        ?.querySelector<HTMLElement>("[data-cart-empty] a")
        ?.focus({ preventScroll: true });
    }
  }, [empty]);
  let continueLink = settings.cartContinueLink?.trim();
  let externalLink = tryParseUrl(continueLink ?? "");
  let continueHref = CART_CONTINUE_HREF;
  if (continueLink?.startsWith("/") && !/^\/[/\\]/.test(continueLink)) {
    continueHref = continueLink;
  } else if (
    externalLink?.protocol === "https:" &&
    !externalLink.username &&
    !externalLink.password
  ) {
    continueHref = externalLink.href;
  }

  return (
    <section
      ref={panel}
      tabIndex={-1}
      data-cart-items
      aria-label={t("cart.items")}
      className={cn(
        "min-w-0 font-sans",
        !pageEmpty && "rounded-sm bg-background md:rounded-md",
        empty ? "col-span-full" : "p-5 md:p-6",
      )}
    >
      {feedback}
      {children ? (
        <>
          <div
            aria-hidden="true"
            className="cart-line-grid cart-line-head border-b border-border-subtle pb-6 font-sans text-sm text-text-muted"
          >
            <span className="cart-line-product">{t("cart.product")}</span>
            <span className="cart-line-price text-center">
              {t("cart.price")}
            </span>
            <span className="cart-line-quantity text-center">
              {t("cart.quantity")}
            </span>
            <span className="cart-line-total text-center">
              {t("cart.lineTotal")}
            </span>
            <span className="sr-only">{t("cart.remove")}</span>
          </div>
          <ul className="grid">{children}</ul>
        </>
      ) : (
        !updating && (
          <div
            className={
              pageEmpty
                ? "cart-page-empty mx-auto max-w-prose px-5"
                : "mx-auto grid max-w-prose justify-items-center gap-4 px-5 py-8 text-center md:py-12"
            }
            data-cart-empty
          >
            {pageEmpty ? (
              <div className="grid min-w-0 gap-2">
                <h1 className="text-heading-h3">{t("cart.emptyHeading")}</h1>
                <p className="wrap-anywhere text-ui-base">
                  {settings.cartEmptyCopy?.trim() || t("cart.emptyPageMessage")}
                </p>
              </div>
            ) : (
              <p className="wrap-anywhere font-body text-body">
                {settings.cartEmptyCopy?.trim() || t("cart.empty")}
              </p>
            )}
            <Button
              href={continueHref}
              className={cn(
                "max-w-full wrap-anywhere whitespace-normal",
                pageEmpty && "cart-page-empty-action",
              )}
            >
              {settings.cartContinueLabel?.trim() ||
                t(pageEmpty ? "cart.emptyPageAction" : "cart.continueShopping")}
            </Button>
          </div>
        )
      )}
      <p role="status" className="sr-only">
        {updating ? t("cart.updating") : null}
      </p>
    </section>
  );
}
