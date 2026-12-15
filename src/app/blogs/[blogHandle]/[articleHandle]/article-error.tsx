"use client";

import { useTranslation } from "@weaverse/hydrogen/next";

export function ArticleError() {
  let { t } = useTranslation();
  return (
    <div
      role="alert"
      className="bg-surface-subtle px-page-mobile py-20 text-center text-text-main"
    >
      <p>{t("article.error")}</p>
      <button
        type="button"
        className="mt-4 underline"
        onClick={() => window.location.reload()}
      >
        {t("errors.retry")}
      </button>
    </div>
  );
}
