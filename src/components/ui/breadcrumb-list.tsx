import Link from "@/components/storefront-link";
import type { ReactNode } from "react";

export function BreadcrumbList({
  home,
  current,
  children,
  separator,
}: {
  home: string;
  current: string;
  children?: ReactNode;
  separator?: ReactNode;
}) {
  return (
    <ol>
      <li>
        <Link href="/">{home}</Link>
      </li>
      {children}
      <li aria-current="page">
        {separator}
        {current}
      </li>
    </ol>
  );
}
