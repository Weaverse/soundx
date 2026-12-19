import { useTranslation } from "@weaverse/hydrogen/next";
import {
  type FormEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type {
  ReviewField,
  ReviewSubmissionResult,
} from "@/lib/storefront/reviews/product-reviews-types";
import { RatingStar, STAR_LEVELS } from "./stars";

const FIELDS = [
  { name: "name", maxLength: 100, autoComplete: "name", error: "invalidName" },
  {
    name: "email",
    maxLength: 254,
    autoComplete: "email",
    error: "invalidEmail",
  },
  { name: "body", maxLength: 5000, autoComplete: "off", error: "invalidBody" },
] as const;
const EMAIL_PATTERN = "[^\\s@]+@[^\\s@]+\\.[^\\s@]+";

function isValid(form: HTMLFormElement) {
  let group = form.elements.namedItem("rating") as RadioNodeList;
  return (
    Number(group.value) >= 1 &&
    FIELDS.every(({ name, maxLength }) => {
      let input = form.elements.namedItem(name) as
        | HTMLInputElement
        | HTMLTextAreaElement;
      let value = input.value.trim();
      return (
        value.length > 0 && value.length <= maxLength && input.validity.valid
      );
    })
  );
}

export function ReviewForm({
  canSubmit,
  preview,
  handle,
  onCancel,
  onComplete,
}: {
  canSubmit: boolean;
  preview: boolean;
  handle: string;
  onCancel: () => void;
  onComplete: (status: "accepted" | "uncertain" | "preview") => void;
}) {
  let { t } = useTranslation();
  let form = useRef<HTMLFormElement>(null);
  let firstStar = useRef<HTMLInputElement>(null);
  let submitting = useRef(false);
  let focusError = useRef<ReviewField>(undefined);
  let prefix = useId();
  let [rating, setRating] = useState(0);
  let [valid, setValid] = useState(false);
  let [receipt, setReceipt] = useState<ReviewSubmissionResult>();
  let [pending, startTransition] = useTransition();
  let invalid = receipt?.status === "invalid" ? receipt.fields : [];

  useEffect(() => {
    firstStar.current?.focus();
  }, []);
  useEffect(() => {
    if (pending || receipt?.status !== "invalid" || !focusError.current) return;
    let first = focusError.current;
    focusError.current = undefined;
    if (first === "rating") {
      let checked = form.current?.querySelector<HTMLInputElement>(
        "input[name=rating]:checked",
      );
      (checked ?? firstStar.current)?.focus();
      return;
    }
    let input = form.current?.elements.namedItem(first) as HTMLElement | null;
    input?.focus();
  }, [receipt, pending]);

  function submit(element: HTMLFormElement) {
    if (
      !canSubmit ||
      submitting.current ||
      pending ||
      invalid.length ||
      !isValid(element)
    )
      return;
    let payload = new FormData(element);
    submitting.current = true;
    setReceipt(undefined);
    startTransition(async () => {
      try {
        let { submitProductReview } = await import(
          "@/app/products/[handle]/review-actions"
        );
        let response = await submitProductReview(handle, preview, payload);
        if (
          response.status === "accepted" ||
          response.status === "uncertain" ||
          response.status === "preview"
        ) {
          onComplete(response.status);
        } else {
          if (response.status === "invalid")
            focusError.current = response.fields[0];
          setReceipt(response);
        }
      } catch {
        // A transport failure cannot tell us whether the provider accepted the review.
        onComplete("uncertain");
      } finally {
        submitting.current = false;
      }
    });
  }

  function update(formElement: HTMLFormElement, field: ReviewField) {
    setValid(isValid(formElement));
    setReceipt((current) => {
      if (current?.status !== "invalid" || !current.fields.includes(field))
        return current;
      let fields = current.fields.filter((name) => name !== field);
      return fields.length ? { status: "invalid", fields } : undefined;
    });
  }

  function renderField({
    name,
    maxLength,
    autoComplete,
    error,
  }: (typeof FIELDS)[number]) {
    let id = `${prefix}-${name}`;
    let hasError = invalid.includes(name);
    let props = {
      id,
      name,
      maxLength,
      autoComplete,
      readOnly: pending,
      required: true,
      "aria-invalid": hasError || undefined,
      "aria-describedby": hasError ? `${id}-error` : undefined,
      onInput: (event: FormEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (event.currentTarget.form) update(event.currentTarget.form, name);
      },
    };
    return (
      <div className="soundx-reviews__field" data-field={name}>
        <label className="text-ui-base-medium" htmlFor={id}>
          {t(`customerReviews.${name}`)}
        </label>
        {name === "body" ? (
          <Textarea {...props} className="soundx-reviews__textarea" />
        ) : (
          <Input
            {...props}
            className="soundx-reviews__input"
            type={name === "email" ? "email" : "text"}
            pattern={name === "email" ? EMAIL_PATTERN : undefined}
            inputClassName="text-text-main"
          />
        )}
        {hasError && (
          <p id={`${id}-error`} role="alert">
            {t(`customerReviews.${error}`)}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      ref={form}
      className="soundx-reviews__form"
      aria-busy={pending}
      aria-label={t("customerReviews.writeReview")}
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || submitting.current || pending) return;
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }}
    >
      <div className="soundx-reviews__fields">
        <fieldset className="soundx-reviews__rating" disabled={pending}>
          <legend className="text-ui-base-medium">
            {t("customerReviews.rating")}
          </legend>
          <div className="soundx-reviews__choices">
            {STAR_LEVELS.map((level) => (
              <label className="soundx-reviews__choice" key={level}>
                <input
                  className="sr-only"
                  ref={level === 1 ? firstStar : undefined}
                  type="radio"
                  name="rating"
                  value={level}
                  required
                  aria-invalid={invalid.includes("rating") || undefined}
                  aria-describedby={
                    invalid.includes("rating")
                      ? `${prefix}-rating-error`
                      : undefined
                  }
                  checked={rating === level}
                  onChange={(event) => {
                    setRating(level);
                    if (event.currentTarget.form)
                      update(event.currentTarget.form, "rating");
                  }}
                />
                <span className="sr-only">
                  {t(
                    level === 1
                      ? "customerReviews.starOne"
                      : "customerReviews.star",
                    { count: level },
                  )}
                </span>
                <RatingStar size={20} fill={level <= rating ? 1 : 0} />
              </label>
            ))}
          </div>
          {invalid.includes("rating") && (
            <p id={`${prefix}-rating-error`} role="alert">
              {t("customerReviews.invalidRating")}
            </p>
          )}
        </fieldset>
        <div className="soundx-reviews__identity">
          {renderField(FIELDS[0])}
          {renderField(FIELDS[1])}
        </div>
        {renderField(FIELDS[2])}
        <div hidden>
          <input name="website" tabIndex={-1} autoComplete="off" />
        </div>
      </div>
      <div className="soundx-reviews__form-actions">
        <Button
          className="soundx-reviews__cancel"
          variant="outlined"
          disabled={pending}
          onClick={() => {
            if (!submitting.current) onCancel();
          }}
        >
          {t("customerReviews.cancel")}
        </Button>
        <Button
          className="soundx-reviews__submit"
          type="submit"
          disabled={!canSubmit || !valid || pending || invalid.length > 0}
        >
          {t(pending ? "customerReviews.submitting" : "customerReviews.submit")}
        </Button>
      </div>
      <p role="status" className="sr-only">
        {pending && t("customerReviews.submitting")}
      </p>
      {!canSubmit ? (
        <p>{t("customerReviews.submissionUnavailable")}</p>
      ) : (
        receipt &&
        receipt.status !== "invalid" && (
          <p role="alert">
            {t(
              receipt.status === "unavailable"
                ? "customerReviews.submissionUnavailable"
                : `customerReviews.${receipt.status}`,
            )}
          </p>
        )
      )}
    </form>
  );
}
