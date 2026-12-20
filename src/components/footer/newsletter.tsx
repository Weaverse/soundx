"use client";

import { useId } from "react";
import { NewsletterUnavailable } from "@/components/newsletter-unavailable";
import { cn } from "@/lib/cn";

import type { FooterNewsletter as FooterNewsletterContent } from "./types";

type FooterNewsletterProps = {
  newsletter: FooterNewsletterContent;
  className?: string;
};

export default function FooterNewsletter({
  newsletter,
  className,
}: FooterNewsletterProps) {
  let headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={cn("flex min-w-0 flex-col font-body", className)}
    >
      <div className="flex min-h-[257px] flex-col justify-center gap-4 px-6 pt-20 pb-14 min-[430px]:px-14">
        <p className="m-0 font-sans text-[11px] leading-normal font-bold text-text-subtle uppercase lg:text-footer-text">
          {newsletter.eyebrow}
        </p>

        <p className="m-0 text-[24px] leading-[1.3] font-normal text-footer-text">
          {newsletter.description}
        </p>
      </div>

      <div
        className={cn(
          "flex min-h-[311px] flex-1 flex-col justify-between gap-8",
          "bg-[#503C8C] p-6 min-[430px]:p-14",
          "lg:rounded-2xl",
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 font-sans text-[10px] leading-normal font-medium text-text-subtle uppercase lg:text-footer-text">
          <p className="m-0">{newsletter.formLabel}</p>
          <p className="m-0">{newsletter.frequency}</p>
        </div>

        <h2
          id={headingId}
          className="m-0 font-heading text-[32px] leading-[1.2] font-medium text-white"
        >
          {newsletter.heading}
        </h2>

        <NewsletterUnavailable className="m-0 font-sans text-[13px] leading-normal text-footer-text" />
      </div>
    </section>
  );
}
