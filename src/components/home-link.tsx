"use client";

import { useTranslation } from "@weaverse/hydrogen/next";
import { useLinkStatus } from "next/link";
import Link from "@/components/storefront-link";
import type { ComponentProps } from "react";
import "./home-link.css";

function HomeLinkProgress() {
  let { pending } = useLinkStatus();
  let { t } = useTranslation();

  if (!pending) return null;

  return (
    <span role="status">
      <span className="sr-only">{t("home.loading")}</span>
      <span
        aria-hidden="true"
        className="soundx-home-progress pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5"
      >
        <span className="soundx-home-progress__fill block h-full origin-left bg-interaction-accent" />
      </span>
    </span>
  );
}

export function HomeLink({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props}>
      {children}
      <HomeLinkProgress />
    </Link>
  );
}
