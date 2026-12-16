"use client";

import { useTranslation } from "@weaverse/hydrogen/next";

export function AccountCopy({
  name,
  values,
}: {
  name: string;
  values?: Record<string, string | number>;
}) {
  let { t } = useTranslation();
  return <>{t(`account.${name}`, values)}</>;
}
