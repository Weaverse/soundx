"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";

export function NewsletterUnavailable({ className }: { className?: string }) {
  let { t } = useTranslation();
  let message = t("newsletter.unavailable");

  return (
    <p className={className}>
      {message && message !== "newsletter.unavailable"
        ? message
        : STATIC_CONTENT.newsletter.unavailable}
    </p>
  );
}
