"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { BUTTON_INTERACTION, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";
import {
  useCart,
  useCartActions,
  useCartForm,
  useGiftCardUpdates,
} from "@/lib/storefront/shopify/cart-client";
import {
  confirmedDiscount,
  confirmedNote,
  findDiscountCode,
  normalizeCartNote,
} from "./cart-drawer-state";

export const CART_EDITOR_ID = "cart-drawer-editor";

type Feedback = { text: string; saved?: boolean };

function CartEditorFeedback({
  id,
  feedback,
}: {
  id: string;
  feedback: Feedback | null;
}) {
  return (
    <p
      id={id}
      role={feedback && !feedback.saved ? "alert" : "status"}
      className="flex min-w-0 items-start justify-center gap-2 wrap-anywhere rounded-sm bg-surface-subtle px-6 py-[18px] text-sm empty:hidden"
    >
      {feedback && (
        <>
          <Icon
            name={feedback.saved ? "check" : "x"}
            size={16}
            className="mt-0.5"
          />
          <span>{feedback.text}</span>
        </>
      )}
    </p>
  );
}

export function CartDrawerEditor({
  kind,
  open,
  onClose,
}: {
  kind: "note" | "discount" | "giftCard";
  open: boolean;
  onClose: () => void;
}) {
  let { t } = useTranslation();
  let title = t(
    kind === "giftCard"
      ? "cart.giftCard"
      : kind === "note"
        ? "cart.orderNote"
        : "cart.drawerDiscountCode",
  );
  let heading = useRef<HTMLHeadingElement>(null);
  let titleId = useId();

  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <section
      id={CART_EDITOR_ID}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      inert={!open}
      data-open={open || undefined}
      className="cart-drawer-editor"
    >
      <div className="flex items-center justify-between gap-2">
        <h3
          ref={heading}
          tabIndex={-1}
          id={titleId}
          className="text-sm leading-[17px] font-medium"
        >
          {title}
        </h3>
        <button
          type="button"
          aria-label={t("cart.closeEditor", { title })}
          className={cn(
            "relative grid size-4 cursor-pointer place-items-center rounded-sm before:absolute before:-inset-2 hover:bg-surface-subtle",
            BUTTON_INTERACTION,
          )}
          onClick={onClose}
        >
          <Icon name="x" size={16} />
        </button>
      </div>
      {kind === "giftCard" ? (
        <GiftCardForm open={open} />
      ) : (
        <EditorForm kind={kind} open={open} />
      )}
    </section>
  );
}

function GiftCardForm({ open }: { open: boolean }) {
  let { t } = useTranslation();
  let { pending, update } = useGiftCardUpdates();
  let [draft, setDraft] = useState("");
  let [feedback, setFeedback] = useState<Feedback | null>(null);
  let visibleFeedback = open && !pending ? feedback : null;
  let feedbackId = useId();
  let fieldLabel = t("cart.giftCardCode");

  return (
    <form
      method="post"
      className="grid gap-2"
      aria-busy={pending}
      onSubmit={async (event) => {
        event.preventDefault();
        if (!open || pending) return;
        let code = draft.trim();
        if (!code) {
          setFeedback({ text: t("cart.applyGiftCardError") });
          return;
        }
        setFeedback(null);
        if (await update({ intent: "add", code })) {
          setDraft((current) => (current === draft ? "" : current));
          setFeedback({ text: t("cart.drawerGiftCardSaved"), saved: true });
        } else {
          setFeedback({ text: t("cart.drawerGiftCardError") });
        }
      }}
    >
      <Input
        value={open ? draft : ""}
        required
        readOnly={pending}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label={fieldLabel}
        aria-invalid={
          visibleFeedback && !visibleFeedback.saved ? true : undefined
        }
        aria-describedby={visibleFeedback ? feedbackId : undefined}
        placeholder={t("cart.giftCard")}
        className="items-stretch! rounded-[12px] p-0! inset-ring-1!"
        inputClassName="min-h-[45px] px-3! text-sm font-normal"
        onChange={(event) => {
          setDraft(event.currentTarget.value);
          setFeedback(null);
        }}
      />
      <CartEditorFeedback id={feedbackId} feedback={visibleFeedback} />
      <Button
        type="submit"
        fullWidth
        disabled={pending}
        className="cart-drawer-cta min-h-[49px] py-3"
      >
        {t("cart.applyDiscount")}
      </Button>
    </form>
  );
}

function EditorForm({
  kind,
  open,
}: {
  kind: "note" | "discount";
  open: boolean;
}) {
  let { t } = useTranslation();
  let { formProps, register } = useCartForm();
  let { refresh } = useCartActions();
  let isNote = kind === "note";
  let note = useCart((state) => state.data.note);
  let codes = useCart((state) => state.data.discountCodes);
  let pending = useCart((state) =>
    isNote
      ? state.pending.note
      : state.pending.cost || state.pending.discountCodes.size > 0,
  );
  let revalidating = useCart((state) => state.revalidating);
  let errors = useCart((state) => state.errors);
  let [draft, setDraft] = useState<string | null>(null);
  let draftEdited = useRef(false);
  let [request, setRequest] = useState<{
    value: string;
    networkUpdatedAt: number;
    verifying: boolean;
  } | null>(null);
  let [feedback, setFeedback] = useState<Feedback | null>(null);
  let feedbackId = useId();
  let draftValue = draft ?? (isNote ? normalizeCartNote(note) : "");
  let buttonLabel = t(isNote ? "cart.addNote" : "cart.applyDiscount");
  let successText = t(
    isNote ? "cart.drawerNoteSaved" : "cart.drawerDiscountSaved",
  );
  let errorText = t(
    isNote ? "cart.drawerNoteError" : "cart.drawerDiscountError",
  );

  useEffect(() => {
    if (!open || !request || pending || revalidating) return;
    let networkFailed =
      errors.networkUpdatedAt !== request.networkUpdatedAt &&
      errors.network.length > 0;
    let scoped = isNote
      ? errors.note
      : [...errors.discountCodes].find(
          ([code]) => code.toLowerCase() === request.value.toLowerCase(),
        )?.[1];
    let failed =
      networkFailed ||
      Boolean(scoped?.userErrors[0]?.message ?? scoped?.warnings[0]?.message);

    // Hydrogen can fold the submitted note into settled state even when the
    // response contains a different note. Verify against a fresh session read.
    if (isNote && !failed && !request.verifying) {
      setRequest({ ...request, verifying: true });
      refresh();
      return;
    }

    let saved = isNote
      ? confirmedNote(note, request.value, failed)
      : confirmedDiscount(codes, request.value, false, failed);
    setRequest(null);
    if (!saved) {
      setFeedback({ text: errorText });
    } else {
      if (!draftEdited.current) setDraft(isNote ? null : "");
      setFeedback({ text: successText, saved: true });
    }
  }, [
    codes,
    errorText,
    errors,
    isNote,
    note,
    open,
    pending,
    refresh,
    request,
    revalidating,
    successText,
  ]);

  let saving = pending || revalidating || request !== null;
  let visibleFeedback = open && !saving ? feedback : null;
  let fieldLabel = t(isNote ? "cart.orderNote" : "cart.drawerDiscountCode");
  let fieldFeedback = {
    "aria-label": fieldLabel,
    "aria-describedby": visibleFeedback ? feedbackId : undefined,
    "aria-invalid":
      visibleFeedback && !visibleFeedback.saved ? true : undefined,
  };

  function changeDraft(value: string) {
    draftEdited.current = true;
    setDraft(value);
    setFeedback(null);
  }

  return (
    <form
      {...formProps({
        beforeSubmit(event) {
          let field = event.currentTarget.elements.namedItem(
            isNote ? "note" : "discountCode",
          );
          if (
            !open ||
            saving ||
            !(
              field instanceof HTMLInputElement ||
              field instanceof HTMLTextAreaElement
            )
          ) {
            event.preventDefault();
            return;
          }
          if (!isNote) {
            let code = field.value.trim();
            if (!code || findDiscountCode(codes, code)) {
              event.preventDefault();
              setFeedback({
                text: t(
                  code ? "cart.discountDuplicate" : "cart.discountRequired",
                ),
              });
              return;
            }
            field.value = code;
            setDraft(code);
          } else {
            setDraft(field.value);
          }
          draftEdited.current = false;
          setRequest({
            value: field.value,
            networkUpdatedAt: errors.networkUpdatedAt,
            verifying: false,
          });
          setFeedback(null);
        },
      })}
      aria-busy={saving}
      className="grid gap-2"
    >
      {isNote ? (
        <Textarea
          {...register("note", { value: draftValue })}
          {...fieldFeedback}
          variant="order-note"
          placeholder={t("cart.notePlaceholder")}
          className="h-[108px] text-sm"
          onChange={(event) => changeDraft(event.currentTarget.value)}
        />
      ) : (
        <Input
          {...register("discountCode", { value: draftValue })}
          {...fieldFeedback}
          placeholder={fieldLabel}
          spellCheck={false}
          className="items-stretch! rounded-[12px] p-0! inset-ring-1!"
          inputClassName="min-h-[45px] px-3! text-sm font-normal"
          onChange={(event) => changeDraft(event.currentTarget.value)}
        />
      )}
      <CartEditorFeedback id={feedbackId} feedback={visibleFeedback} />
      <Button
        {...(isNote ? register("note-update") : register("discount-apply"))}
        type="submit"
        fullWidth
        aria-disabled={saving || undefined}
        className="cart-drawer-cta min-h-[49px] py-3"
      >
        {saving
          ? t(isNote ? "cart.savingNote" : "cart.updatingDiscount")
          : buttonLabel}
      </Button>
    </form>
  );
}
