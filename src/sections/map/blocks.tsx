import { type Ref, useContext } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { MAP_CONTEXT } from "./context";

type LabelProps = WeaverseElementProps & { label?: string };
type DetailsProps = LabelProps & {
  ref?: Ref<HTMLDivElement>;
};

export function MapHeading({
  content,
  headingLevel,
  className,
  ref,
  ...rest
}: WeaverseElementProps & {
  content?: string;
  headingLevel?: string;
  ref?: Ref<HTMLHeadingElement>;
}) {
  let { editable } = useContext(MAP_CONTEXT);
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "store-map__heading-default text-heading-h4",
  );
  if (!content?.trim() && !editable) return null;

  return (
    <Heading
      {...elementAttributes(rest)}
      ref={ref}
      className={cn(
        "store-map__heading wrap-anywhere font-heading empty:min-h-[1lh]",
        typography,
        className,
      )}
    >
      {content?.trim() ? content : undefined}
    </Heading>
  );
}

function MapDetails({
  kind,
  label,
  values,
  className,
  ref,
  ...rest
}: DetailsProps & { kind: "address" | "hours"; values: string[] }) {
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("store-map__details wrap-anywhere", className)}
      data-detail={kind}
    >
      {label?.trim() && (
        <p className="store-map__label font-body text-text-subtle">{label}</p>
      )}
      {values.map((line, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: Authored lines can repeat and have no separate identity.
        <p key={index} className="store-map__value font-sans">
          {line}
        </p>
      ))}
    </div>
  );
}

export function MapAddress(props: DetailsProps) {
  let { address, editable } = useContext(MAP_CONTEXT);
  if (!address && !editable) return null;

  return (
    <MapDetails {...props} kind="address" values={address ? [address] : []} />
  );
}

export function MapOpeningHours({
  content,
  ...props
}: DetailsProps & { content?: string }) {
  let { editable } = useContext(MAP_CONTEXT);
  let lines = content?.trim().split(/\r\n?|\n/) ?? [];
  if (!lines[0] && !editable) return null;

  return <MapDetails {...props} kind="hours" values={lines[0] ? lines : []} />;
}

export function MapDirections({
  label,
  className,
  ref,
  ...rest
}: LabelProps & {
  ref?: Ref<HTMLDivElement>;
}) {
  let { address, editable } = useContext(MAP_CONTEXT);
  if (!label?.trim() && !editable) return null;

  let buttonClassName =
    "duration-400! max-w-full whitespace-normal! wrap-anywhere";
  let href =
    address && label?.trim()
      ? `https://www.google.com/maps/dir/?${new URLSearchParams({
          api: "1",
          destination: address,
        })}`
      : undefined;

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("store-map__directions", className)}
    >
      {href ? (
        <Button
          className={buttonClassName}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>
            {label}
            <span className="sr-only"> {STATIC_CONTENT.map.newTab}</span>
          </span>
        </Button>
      ) : label?.trim() ? (
        <Button className={buttonClassName} disabled>
          {label}
        </Button>
      ) : null}
    </div>
  );
}
