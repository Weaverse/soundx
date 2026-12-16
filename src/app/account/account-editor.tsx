"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import { useRouter } from "next/navigation";
import {
  type MouseEvent,
  type ReactNode,
  useActionState,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import {
  type AccountActionResult,
  type AccountFieldValues,
  ADDRESS_FIELDS,
  NAME_FIELDS,
} from "./account-fields";

type EditorKind = "profile" | "create" | "address" | "remove";
type EditorAction = (
  state: AccountActionResult,
  form: FormData,
) => Promise<AccountActionResult>;

const EDITOR_LABELS = {
  profile: {
    title: "editProfile",
    trigger: "edit",
    submit: "save",
    pending: "saving",
  },
  create: {
    title: "addAddress",
    trigger: "addAddress",
    submit: "add",
    pending: "adding",
  },
  address: {
    title: "editAddress",
    trigger: "edit",
    submit: "save",
    pending: "saving",
  },
  remove: {
    title: "removeAddress",
    trigger: "remove",
    submit: "remove",
    pending: "removing",
  },
} as const;

function EditorFields({
  kind,
  initial,
  isDefault,
}: {
  kind: Exclude<EditorKind, "remove">;
  initial: AccountFieldValues;
  isDefault: boolean;
}) {
  let { t } = useTranslation();
  let [values, setValues] = useState(initial);
  let [makeDefault, setMakeDefault] = useState(isDefault);
  let id = useId();
  let fields = kind === "profile" ? NAME_FIELDS : ADDRESS_FIELDS;
  return (
    <>
      <div className="grid gap-3">
        {fields.map(({ name, maxLength, autoComplete, required }) => {
          let label = t(`account.fields.${name}`);
          let hint =
            name === "countryCode"
              ? "countryHint"
              : name === "phoneNumber"
                ? "phoneHint"
                : null;
          return (
            <div className="grid min-w-0 gap-1" key={name}>
              <label className="sr-only" htmlFor={`${id}-${name}`}>
                {label}
              </label>
              <Input
                id={`${id}-${name}`}
                name={name}
                placeholder={label}
                autoComplete={autoComplete}
                maxLength={maxLength}
                required={required}
                type={name === "phoneNumber" ? "tel" : "text"}
                aria-describedby={hint ? `${id}-${hint}` : undefined}
                className="account-editor-input"
                inputClassName="text-text-main"
                value={values[name] ?? ""}
                onChange={(event) =>
                  setValues({ ...values, [name]: event.target.value })
                }
              />
              {hint && (
                <p id={`${id}-${hint}`} className="text-sm">
                  {t(`account.${hint}`)}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {kind !== "profile" && (
        <Checkbox
          name="defaultAddress"
          label={t("account.setDefault")}
          checked={makeDefault}
          disabled={isDefault}
          onChange={(event) => setMakeDefault(event.target.checked)}
        />
      )}
      {isDefault && <input type="hidden" name="defaultAddress" value="on" />}
    </>
  );
}

function EditorForm({
  kind,
  action,
  initial,
  isDefault,
  exiting,
  onSuccess,
  onCancel,
  onPendingChange,
}: {
  kind: EditorKind;
  action: EditorAction;
  initial: AccountFieldValues;
  isDefault: boolean;
  exiting: boolean;
  onSuccess: () => void;
  onCancel: () => void;
  onPendingChange: (pending: boolean) => void;
}) {
  let { t } = useTranslation();
  let [result, submit, pending] = useActionState(action, null);
  useLayoutEffect(() => {
    onPendingChange(pending);
  }, [onPendingChange, pending]);
  useLayoutEffect(() => {
    if (result === "success") onSuccess();
  }, [result, onSuccess]);

  let removing = kind === "remove";
  let labels = EDITOR_LABELS[kind];
  let submitLabel = pending ? labels.pending : labels.submit;
  let error =
    result === "unauthorized"
      ? "sessionExpired"
      : result === "invalid"
        ? "invalid"
        : result === "failed"
          ? removing
            ? "removeFailed"
            : "failed"
          : null;
  return (
    <form
      action={submit}
      onSubmitCapture={(event) => {
        if (pending || exiting || result === "success") event.preventDefault();
      }}
      className={cn("grid", removing ? "gap-5" : "gap-3")}
      aria-busy={pending}
    >
      {kind === "remove" ? (
        <p>{t("account.confirmRemove")}</p>
      ) : (
        <fieldset disabled={pending} className="grid min-w-0 gap-3">
          <EditorFields kind={kind} initial={initial} isDefault={isDefault} />
        </fieldset>
      )}
      {error && <p role="alert">{t(`account.${error}`)}</p>}
      <div
        className={cn(
          "flex flex-wrap gap-3",
          !removing && "account-editor-actions",
        )}
      >
        <Button variant="outlined" onClick={onCancel} disabled={pending}>
          {t("account.cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {t(`account.${submitLabel}`)}
        </Button>
      </div>
    </form>
  );
}

export function AccountEditor({
  kind,
  action,
  initial = {},
  isDefault = false,
}: {
  kind: EditorKind;
  action: EditorAction;
  initial?: AccountFieldValues;
  isDefault?: boolean;
}) {
  let { t } = useTranslation();
  let router = useRouter();
  let dialog = useRef<HTMLDialogElement>(null);
  let opener = useRef<HTMLButtonElement>(null);
  let closeButton = useRef<HTMLButtonElement>(null);
  let titleId = useId();
  let [open, setOpen] = useState(false);
  let [pending, setPending] = useState(false);
  let [exit, setExit] = useState<"dismiss" | "success" | null>(null);
  let labels = EDITOR_LABELS[kind];
  let editing = kind !== "remove";

  useLayoutEffect(() => {
    let popup = dialog.current;
    let viewport = window.visualViewport;
    if (!editing || !open || !popup || !viewport) return;

    // The keyboard can shrink the visual viewport without changing dvh.
    let syncViewport = () => {
      popup.style.setProperty(
        "--account-editor-height",
        `${viewport.height}px`,
      );
      popup.style.setProperty(
        "--account-editor-top",
        `${viewport.offsetTop}px`,
      );
    };

    syncViewport();
    viewport.addEventListener("resize", syncViewport);
    viewport.addEventListener("scroll", syncViewport);
    return () => {
      viewport.removeEventListener("resize", syncViewport);
      viewport.removeEventListener("scroll", syncViewport);
      popup.style.removeProperty("--account-editor-height");
      popup.style.removeProperty("--account-editor-top");
    };
  }, [editing, open]);

  useLayoutEffect(() => {
    let popup = dialog.current;
    if (!exit || !popup?.open) return;

    if (!popup.contains(document.activeElement)) {
      closeButton.current?.focus({ preventScroll: true });
    }

    // Start from the visible opacity if the dialog is still fading in.
    popup.style.setProperty(
      "--account-exit-opacity",
      getComputedStyle(popup).opacity,
    );
    popup.style.setProperty(
      "--account-backdrop-exit-opacity",
      getComputedStyle(popup, "::backdrop").opacity,
    );
    popup.dataset.exiting = "";

    let active = true;
    let finish = () => {
      if (!active || !popup.open) return;
      active = false;
      popup.close();
      delete popup.dataset.exiting;
      popup.style.removeProperty("--account-exit-opacity");
      popup.style.removeProperty("--account-backdrop-exit-opacity");
      setOpen(false);
      setExit(null);

      let focusTarget =
        exit === "success" && kind === "remove"
          ? document.getElementById("addresses-heading")
          : opener.current;
      focusTarget?.focus({ preventScroll: true });
      if (exit === "success") router.refresh();
    };

    let animations = popup
      .getAnimations({ subtree: true })
      .filter(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName === "account-dialog-out",
      );
    if (animations.length === 0) {
      finish();
      return;
    }

    // A preference change can cancel the CSS animations while they are running.
    Promise.allSettled(animations.map((animation) => animation.finished)).then(
      finish,
    );
    return () => {
      active = false;
    };
  }, [exit, kind, router]);

  function show(event: MouseEvent<HTMLButtonElement>) {
    let popup = dialog.current;
    if (!popup || popup.open) return;
    opener.current = event.currentTarget;
    popup.showModal();
    setOpen(true);
  }
  function close() {
    if (!pending && dialog.current?.open) {
      setExit((current) => current ?? "dismiss");
    }
  }
  let saved = useCallback(() => {
    if (dialog.current?.open) {
      setExit((current) => current ?? "success");
    }
  }, []);
  let trigger: ReactNode =
    kind === "create" ? (
      <Button onClick={show} aria-haspopup="dialog">
        {t("account.addAddress")}
      </Button>
    ) : (
      <button
        type="button"
        className={cn("account-link", kind === "remove" && "account-remove")}
        onClick={show}
        aria-haspopup="dialog"
        aria-label={t(`account.${labels.title}`)}
      >
        {t(`account.${labels.trigger}`)}
      </button>
    );

  return (
    <>
      {trigger}
      <dialog
        ref={dialog}
        className={cn("account-dialog", editing && "account-editor-dialog")}
        aria-labelledby={titleId}
        closedby={pending || exit ? "none" : undefined}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
          // A repeated native close request can dispatch a noncancelable event.
          event.preventDefault();
          close();
        }}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
      >
        <div
          className={cn(
            "flex justify-between gap-4",
            editing ? "account-editor-header" : "items-start",
          )}
        >
          <h2 className="font-heading text-heading-h6" id={titleId}>
            {t(`account.${labels.title}`)}
          </h2>
          <button
            ref={closeButton}
            type="button"
            className="account-link p-1"
            aria-label={t("account.close")}
            onClick={close}
            disabled={pending}
          >
            <Icon name="x" />
          </button>
        </div>
        {open && (
          <EditorForm
            kind={kind}
            action={action}
            initial={initial}
            isDefault={isDefault}
            exiting={exit !== null}
            onSuccess={saved}
            onCancel={close}
            onPendingChange={setPending}
          />
        )}
      </dialog>
    </>
  );
}
