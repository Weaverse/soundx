"use client";

import {
  useItemInstance,
  useTranslation,
  type WeaverseImage,
} from "@weaverse/hydrogen/next";
import Image from "next/image";
import {
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { submitContact } from "@/app/contact/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";
import {
  CONTACT_FIELDS,
  type ContactField,
  type ContactResult,
} from "@/lib/contact/fields";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { resolveHeading } from "@/sections/heading-level";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { CONTACT_DEFAULTS } from "./schema";
import "./form.css";

type ContactProps = WeaverseElementProps &
  Partial<
    Record<`${ContactField}Label` | `${ContactField}Placeholder`, string>
  > & {
    image?: Partial<WeaverseImage> | null;
    imageAltText?: string;
    imagePosition?: string;
    heading?: string;
    headingLevel?: string;
    description?: string;
    submitLabel?: string;
    successMessage?: string;
    ref?: Ref<HTMLElement>;
  };

export default function ContactPageForm({
  image = CONTACT_DEFAULTS.image,
  imageAltText = CONTACT_DEFAULTS.imageAltText,
  imagePosition = CONTACT_DEFAULTS.imagePosition,
  heading = CONTACT_DEFAULTS.heading,
  headingLevel,
  description = CONTACT_DEFAULTS.description,
  submitLabel,
  successMessage,
  className,
  ref,
  ...rest
}: ContactProps) {
  let runtime = useItemInstance()?.weaverse;
  let preview = Boolean(runtime?.isDesignMode || runtime?.isPreviewMode);
  let { t } = useTranslation();
  let prefix = useId();
  let submitting = useRef(false);
  let [ready, setReady] = useState(false);
  let [pending, startTransition] = useTransition();
  let [result, setResult] = useState<ContactResult>();
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    "soundx-contact-title text-heading-h5 min-[1024px]:text-heading-h4",
  );

  useEffect(() => setReady(true), []);

  function copy(key: keyof typeof STATIC_CONTENT.contactPage) {
    let path = `contactPage.${key}`;
    let value = t(path);
    return value && value !== path ? value : STATIC_CONTENT.contactPage[key];
  }

  function submit(form: HTMLFormElement) {
    if (!ready || pending || submitting.current) return;
    submitting.current = true;
    let data = new FormData(form);
    setResult(undefined);
    startTransition(async () => {
      try {
        let response = await submitContact(data, preview);
        if (response.status === "accepted" || response.status === "preview")
          form.reset();
        setResult(response);
      } catch {
        setResult({ status: "failed" });
      } finally {
        submitting.current = false;
      }
    });
  }

  return (
    <section
      {...elementAttributes(rest)}
      className={cn(
        "soundx-contact-form mx-auto max-w-[1400px] px-5 min-[768px]:px-8",
        className,
      )}
      ref={ref}
    >
      <div
        className={cn(
          "grid overflow-clip rounded-md bg-background text-text-main",
          image?.url && "min-[1024px]:grid-cols-2",
        )}
      >
        {image?.url && (
          <div className="relative aspect-[390/278] w-full min-[768px]:aspect-[770/448] min-[1024px]:aspect-auto">
            <Image
              fill
              src={image.url}
              alt={imageAltText || ""}
              sizes="(min-width: 1400px) 668px, (min-width: 1024px) 50vw, 100vw"
              className="object-cover"
              style={{ objectPosition: imagePosition }}
              unoptimized={
                !image.url.startsWith("/") || image.url.startsWith("//")
              }
            />
          </div>
        )}
        <form
          method="post"
          noValidate
          aria-busy={pending}
          aria-labelledby={heading ? prefix : undefined}
          onSubmit={(event) => {
            event.preventDefault();
            submit(event.currentTarget);
          }}
          className="flex min-w-0 flex-col gap-6 p-6 wrap-anywhere min-[768px]:p-8 min-[1024px]:px-12 min-[1024px]:py-10"
        >
          {(heading || description) && (
            <div className="grid gap-2">
              {heading && (
                <Heading id={prefix} className={cn("font-heading", typography)}>
                  {heading}
                </Heading>
              )}
              {description && (
                <p className="font-body text-body">{description}</p>
              )}
            </div>
          )}
          <div className="grid items-start gap-4 min-[768px]:grid-cols-2">
            {CONTACT_FIELDS.map(({ name, type, ...attributes }) => {
              let error = result?.status === "review" && result.errors[name];
              let id = `${prefix}-${name}`;
              let label = `${name}Label` as const;
              let placeholder = `${name}Placeholder` as const;
              let props = {
                ...attributes,
                name,
                id,
                readOnly: pending,
                placeholder: rest[placeholder] ?? CONTACT_DEFAULTS[placeholder],
                "aria-invalid": error ? true : undefined,
                "aria-describedby": error ? `${id}-error` : undefined,
              };
              return (
                <div
                  key={name}
                  className={cn(
                    "grid min-w-0 gap-2",
                    type === "textarea" && "col-span-full",
                  )}
                >
                  <label htmlFor={id} className="font-sans text-ui-base-medium">
                    {rest[label]?.trim() || CONTACT_DEFAULTS[label]}{" "}
                    {attributes.required ? (
                      <span aria-hidden="true">*</span>
                    ) : (
                      copy("optional")
                    )}
                  </label>
                  {type === "textarea" ? (
                    <Textarea {...props} className="h-[117px] py-4" />
                  ) : (
                    <Input {...props} type={type} className="h-[49px] py-4" />
                  )}
                  {error && (
                    <p className="text-ui-base" id={`${id}-error`}>
                      {copy(error)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Button
              type="submit"
              disabled={!ready || pending}
              aria-busy={pending}
              className="max-w-full wrap-anywhere whitespace-normal [--motion-control-duration:400ms]"
            >
              {pending
                ? copy("pending")
                : submitLabel?.trim() || CONTACT_DEFAULTS.submitLabel}
            </Button>
            <span className="font-sans text-ui-sm">
              {copy("requiredFields")}
            </span>
          </div>
          <div
            role="status"
            aria-atomic="true"
            className="text-ui-base empty:sr-only"
          >
            {pending
              ? copy("pending")
              : result?.status === "accepted"
                ? successMessage?.trim() || CONTACT_DEFAULTS.successMessage
                : result?.status === "preview" && copy("preview")}
          </div>
          {result &&
            result.status !== "accepted" &&
            result.status !== "preview" && (
              <p role="alert" className="text-ui-base">
                {copy(result.status)}
              </p>
            )}
        </form>
      </div>
    </section>
  );
}

export { schema } from "./schema";
