import Image from "next/image";
import { createContext, type CSSProperties, type Ref, useContext } from "react";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import type { Testimonial } from "./content";
import { TESTIMONIAL_DEFAULTS, type TestimonialsLayout } from "./schema";

type HeadingProps = WeaverseElementProps & {
  content?: string;
  headingLevel?: string;
  ref?: Ref<HTMLHeadingElement>;
};

type ItemProps = WeaverseElementProps & {
  ref?: Ref<HTMLElement>;
};

export const TESTIMONIAL_BLOCK_CONTEXT = createContext<{
  layout: TestimonialsLayout;
  entry?: Testimonial;
  editable: boolean;
} | null>(null);

export function TestimonialsHeading({
  content = TESTIMONIAL_DEFAULTS.heading,
  headingLevel,
  className,
  ref,
  ...rest
}: HeadingProps) {
  let context = useContext(TESTIMONIAL_BLOCK_CONTEXT);
  let text = content?.trim();
  if (context?.layout !== "carousel" || !(text || context.editable)) {
    return null;
  }
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "text-heading-h4",
  );

  return (
    <Heading
      {...elementAttributes(rest)}
      className={cn(
        "soundx-testimonials-heading font-heading",
        typography,
        className,
      )}
      ref={ref}
    >
      {text || STATIC_CONTENT.testimonials.emptyHeading}
    </Heading>
  );
}

function TestimonialImage({
  entry,
  split,
}: {
  entry: Testimonial;
  split: boolean;
}) {
  if (!entry.image) return null;
  let { src, alt } = entry.image;
  return (
    <figure className="soundx-testimonial-image">
      <Image
        src={src}
        alt={alt}
        fill
        sizes={split ? "(min-width: 1024px) 50vw, 100vw" : "120px"}
        unoptimized={!src.startsWith("/") || src.startsWith("//")}
      />
      {split && entry.imageLabel && (
        <figcaption
          className="font-heading text-heading-h5"
          style={
            {
              "--testimonial-image-label-color": entry.imageLabelColor,
            } as CSSProperties
          }
        >
          {entry.imageLabel}
        </figcaption>
      )}
    </figure>
  );
}

function TestimonialRating({ rating }: { rating: number }) {
  return (
    <div
      className="soundx-testimonial-stars"
      role="img"
      aria-label={STATIC_CONTENT.testimonials.rating(rating)}
    >
      {[1, 2, 3, 4, 5].slice(0, rating).map((star) => (
        <svg
          key={star}
          width="20"
          height="20"
          viewBox="0 0 20 20"
          aria-hidden="true"
          focusable="false"
        >
          <path
            fill="currentColor"
            d="M6.86916 6.11665L1.5525 6.88749L1.45833 6.90665C1.31578 6.9445 1.18582 7.01949 1.08174 7.12399C0.977654 7.22848 0.903165 7.35873 0.865881 7.50142C0.828596 7.64412 0.829852 7.79416 0.869519 7.93621C0.909186 8.07827 0.985843 8.20725 1.09166 8.30999L4.94333 12.0592L4.035 17.355L4.02416 17.4467C4.01544 17.5941 4.04605 17.7412 4.11287 17.8729C4.17969 18.0046 4.28032 18.1162 4.40444 18.1962C4.52857 18.2763 4.67174 18.3219 4.81929 18.3284C4.96684 18.3349 5.11347 18.3021 5.24416 18.2333L9.99916 15.7333L14.7433 18.2333L14.8267 18.2717C14.9642 18.3258 15.1137 18.3424 15.2598 18.3198C15.4059 18.2971 15.5433 18.236 15.658 18.1427C15.7727 18.0494 15.8605 17.9273 15.9124 17.7889C15.9643 17.6504 15.9784 17.5007 15.9533 17.355L15.0442 12.0592L18.8975 8.30915L18.9625 8.23832C19.0553 8.12396 19.1162 7.98703 19.1389 7.84148C19.1616 7.69593 19.1453 7.54697 19.0917 7.40976C19.0381 7.27256 18.9491 7.15201 18.8337 7.06041C18.7184 6.96882 18.5808 6.90943 18.435 6.88832L13.1183 6.11665L10.7417 1.29999C10.6729 1.16043 10.5664 1.04292 10.4343 0.96074C10.3022 0.878565 10.1497 0.835012 9.99416 0.835012C9.83858 0.835012 9.68611 0.878565 9.554 0.96074C9.4219 1.04292 9.31543 1.16043 9.24666 1.29999L6.86916 6.11665Z"
          />
        </svg>
      ))}
    </div>
  );
}

export function TestimonialsItem({ className, ref, ...rest }: ItemProps) {
  let context = useContext(TESTIMONIAL_BLOCK_CONTEXT);
  if (!context) return null;
  let { entry, editable, layout } = context;

  if (!entry) {
    return editable ? (
      <article
        {...elementAttributes(rest)}
        className={cn("soundx-testimonial-draft", className)}
        ref={ref}
      >
        {STATIC_CONTENT.testimonials.emptyItem}
      </article>
    ) : null;
  }

  return (
    <article
      {...elementAttributes(rest)}
      className={cn("soundx-testimonial", className)}
      data-image={Boolean(entry.image)}
      ref={ref}
    >
      <TestimonialImage entry={entry} split={layout === "split"} />
      <figure className="soundx-testimonial-content">
        {entry.rating > 0 && <TestimonialRating rating={entry.rating} />}
        <blockquote className="soundx-testimonial-quote">
          {entry.quote}
        </blockquote>
        {entry.author && (
          <figcaption className="soundx-testimonial-author">
            {entry.author}
          </figcaption>
        )}
      </figure>
    </article>
  );
}
