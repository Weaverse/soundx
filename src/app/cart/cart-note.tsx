"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import { type ReactNode, useId, useState } from "react";
import { normalizeCartNote } from "@/components/cart/cart-drawer-state";
import { Icon } from "@/components/icon";
import { BUTTON_INTERACTION, Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";
import { useCart, useCartForm } from "@/lib/storefront/shopify/cart-client";

export function CartNoteDisclosure({
  savedNote,
  children,
}: {
  savedNote?: string;
  children: ReactNode;
}) {
  let { t } = useTranslation();
  return (
    <div data-cart-note>
      {savedNote && (
        <p
          className="mb-2 whitespace-pre-wrap wrap-anywhere text-sm text-text-muted"
          data-cart-saved-note
        >
          {savedNote}
        </p>
      )}
      <details className="disclosure-motion group/note">
        <summary
          className={cn(
            "flex w-full cursor-pointer list-none items-center justify-between gap-3 font-body text-sm/[1.6] font-normal text-text-muted hover:text-text-main active:text-text-main [&::-webkit-details-marker]:hidden",
            BUTTON_INTERACTION,
          )}
        >
          <span className="underline [text-decoration-skip-ink:none]">
            {t("cart.note")}
          </span>
          <Icon
            name="caret-right"
            size={16}
            strokeWidth={1}
            className="group-open/note:rotate-90 motion-safe:transition-[rotate] motion-safe:duration-(--motion-collapse-duration) motion-safe:ease-(--motion-collapse-easing)"
          />
        </summary>
        {children}
      </details>
    </div>
  );
}

export function CartNote() {
  let { t } = useTranslation();
  let { formProps, register } = useCartForm();
  let note = useCart((state) => normalizeCartNote(state.data.note));
  let pending = useCart((state) => state.pending.note);
  let revalidating = useCart((state) => state.revalidating === true);
  let errors = useCart((state) => state.errors.note);
  let feedbackId = useId();
  let [confirmed, setConfirmed] = useState(note);
  let [draft, setDraft] = useState<string | null>(null);
  let [submitted, setSubmitted] = useState<string | null>(null);
  let [result, setResult] = useState<"saved" | "error" | null>(null);
  let value = draft ?? confirmed;
  let saving = pending || (submitted !== null && revalidating);
  let scopedError =
    errors.userErrors[0]?.message ?? errors.warnings[0]?.message;

  if (!pending && !revalidating) {
    if (note !== confirmed) setConfirmed(note);
    if (submitted !== null) {
      let saved = !scopedError && note === submitted;
      setSubmitted(null);
      setResult(saved ? "saved" : "error");
      if (saved && draft === submitted) setDraft(null);
    }
  }

  let error =
    result === "error" && !saving ? (scopedError ?? t("cart.noteError")) : null;

  return (
    <CartNoteDisclosure savedNote={confirmed}>
      <form
        {...formProps({
          beforeSubmit(event) {
            if (saving || submitted !== null || value === confirmed)
              event.preventDefault();
          },
          afterSubmit() {
            setSubmitted(value);
            setResult(null);
          },
        })}
        aria-busy={saving}
        className="mt-3 grid justify-items-start gap-2"
      >
        <Textarea
          {...register("note", { value })}
          aria-label={t("cart.note")}
          rows={3}
          variant="order-note"
          className="min-h-0 resize-y rounded-sm text-sm"
          onChange={(event) => {
            let next = event.currentTarget.value;
            setDraft(next === confirmed && submitted === null ? null : next);
            setResult(null);
          }}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? feedbackId : undefined}
        />
        <Button
          {...register("note-update")}
          type="submit"
          variant="outlined"
          size="sm"
          disabled={saving}
        >
          {t("cart.saveNote")}
        </Button>
        <p role="status" className="empty:hidden text-sm">
          {saving
            ? t("cart.savingNote")
            : result === "saved"
              ? t("cart.noteSaved")
              : null}
        </p>
        {error && (
          <p id={feedbackId} role="alert" className="wrap-anywhere text-sm">
            {error}
          </p>
        )}
      </form>
    </CartNoteDisclosure>
  );
}
