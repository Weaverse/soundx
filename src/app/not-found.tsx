import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import "./not-found.css";

export const metadata: Metadata = {
  title: STATIC_CONTENT.errors.notFoundHeading,
};

export default function NotFound() {
  let { errors } = STATIC_CONTENT;
  return (
    <main
      data-soundx-not-found=""
      className="px-8 pt-10 pb-20 text-center font-sans text-text-main"
    >
      <div className="mx-auto flex min-h-[720px] w-full max-w-[910px] flex-col items-center justify-center gap-10 wrap-anywhere">
        <div className="flex max-w-full flex-col gap-2">
          <p aria-hidden="true" className="text-heading-h2 text-[#cfd5db]">
            {errors.notFoundCode}
          </p>
          <h1 className="text-balance text-heading-h3">
            {errors.notFoundHeading}
          </h1>
          <p className="text-ui-base">{errors.notFoundMessage}</p>
        </div>
        <Button
          href="/"
          variant="primary"
          className="max-w-full whitespace-normal! [--motion-control-duration:400ms]"
        >
          {errors.notFoundAction}
        </Button>
      </div>
    </main>
  );
}
