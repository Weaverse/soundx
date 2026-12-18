"use client";

import { useTranslation, useWeaverse } from "@weaverse/hydrogen/next";
import { useEffect, useRef, useState } from "react";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { isStudioRequest } from "@/lib/storefront/indexing";
import { type NewsletterResult, submitNewsletter } from "./actions";

export function useNewsletter() {
  let runtime = useWeaverse();
  let { t } = useTranslation();
  let submitting = useRef(false);
  let [ready, setReady] = useState(false);
  let [pending, setPending] = useState(false);
  let [result, setResult] = useState<NewsletterResult>();

  useEffect(() => setReady(true), []);

  function copy(key: keyof typeof STATIC_CONTENT.newsletter) {
    let path = `newsletter.${key}`;
    let translated = t(path);
    return translated && translated !== path
      ? translated
      : STATIC_CONTENT.newsletter[key];
  }

  async function submit(form: HTMLFormElement, email: string) {
    if (!ready || submitting.current) return;

    submitting.current = true;
    setPending(true);
    setResult(undefined);

    try {
      let preview = Boolean(
        runtime?.isDesignMode ||
          runtime?.isPreviewMode ||
          isStudioRequest(new URLSearchParams(window.location.search)),
      );
      let status = await submitNewsletter(email, true, preview);
      if (status === "accepted" || status === "preview") form.reset();
      setResult(status);
    } catch {
      setResult("failed");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return {
    ready,
    pending,
    result,
    submit,
    clearResult: () => setResult(undefined),
    copy,
  };
}
