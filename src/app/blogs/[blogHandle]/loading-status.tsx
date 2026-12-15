"use client";

import { useTranslation } from "@weaverse/hydrogen/next";

export function LoadingStatus({
  label,
}: {
  label: "mainBlog.initialLoading" | "article.loading";
}) {
  let { t } = useTranslation();
  return (
    <p role="status" className="sr-only">
      {t(label)}
    </p>
  );
}
