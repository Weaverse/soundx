import type { WeaverseImage } from "@weaverse/hydrogen/next";
import Image from "next/image";
import type { Ref } from "react";
import { cn } from "@/lib/cn";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";

import { type BenefitMarker, resolveBenefitCopy } from "./schema";

export default function HighlightBenefit({
  markerType,
  cardLabel,
  icon = "package",
  customIcon,
  heading,
  subheading,
  description,
  className,
  ref,
  ...rest
}: WeaverseElementProps &
  BenefitMarker & {
    icon?: "package" | "clock" | "support" | "returns" | "custom";
    customIcon?: WeaverseImage;
    heading?: string;
    subheading?: string;
    description?: string;
    ref?: Ref<HTMLElement>;
  }) {
  let title = resolveBenefitCopy(icon, "heading", heading, rest);
  let subtitle = resolveBenefitCopy(icon, "subheading", subheading, rest);
  let body = resolveBenefitCopy(icon, "description", description, rest);
  let src =
    icon === "custom"
      ? customIcon?.url
      : icon
        ? `/icons/highlight/${icon === "returns" ? "package" : icon}.svg`
        : undefined;
  return (
    <article
      {...elementAttributes(rest)}
      ref={ref}
      data-highlight-item="benefit"
      className={cn("soundx-highlight-benefit", className)}
    >
      {markerType === "text" && cardLabel?.trim() && (
        <span className="soundx-highlight-card-label">{cardLabel}</span>
      )}
      {markerType !== "text" && src && (
        <div className="soundx-highlight-icon">
          <Image src={src} alt="" width={24} height={24} unoptimized />
        </div>
      )}
      <div className="soundx-highlight-benefit-copy">
        {title && <h3>{title}</h3>}
        {subtitle && <p className="soundx-highlight-subheading">{subtitle}</p>}
        {body && <p>{body}</p>}
      </div>
    </article>
  );
}

export { highlightBenefitSchema as schema } from "./schema";
