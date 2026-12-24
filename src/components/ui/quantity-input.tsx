"use client";

import Image from "next/image";
import { type ComponentProps, useLayoutEffect, useRef, useState } from "react";

import { Icon } from "@/components/icon";
import { cn } from "@/lib/cn";

type StepperAction = Pick<ComponentProps<"button">, "name" | "value">;

function animateStep(
  input: HTMLInputElement,
  direction: -1 | 1,
  previous: Animation | null,
): Animation | null {
  previous?.cancel();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return null;

  return input.animate(
    [
      { transform: `translateY(${3 * direction}px)`, opacity: 0.65 },
      { transform: "translateY(0)", opacity: 1 },
    ],
    { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
}

export type QuantityInputProps = Omit<
  ComponentProps<"input">,
  "type" | "children" | "value" | "defaultValue" | "min" | "max" | "step"
> & {
  variant?: "default" | "square" | "compact";
  defaultValue?: number;
  value?: string;
  onValueChange?: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  incrementLabel: string;
  decrementLabel: string;
  stepperActions?: { decrease: StepperAction; increase: StepperAction };
};

export function QuantityInput({
  variant = "default",
  incrementLabel,
  decrementLabel,
  stepperActions,
  min = 1,
  max,
  step = 1,
  defaultValue = 1,
  value,
  onValueChange,
  disabled,
  readOnly,
  onChange,
  onBlur,
  ref,
  className,
  ...props
}: QuantityInputProps) {
  let isCompact = variant === "compact";
  let [draft, setDraft] = useState(String(defaultValue));
  let quantity = value ?? draft;
  let setQuantity = onValueChange ?? setDraft;
  let inputRef = useRef<HTMLInputElement>(null);
  let animation = useRef<Animation>(null);
  let submittedStep = useRef<{
    quantity: number;
    direction: -1 | 1;
    focusedButton: HTMLButtonElement | null;
  }>(null);
  let currentQuantity = stepperActions
    ? defaultValue
    : quantity === ""
      ? min
      : Number(quantity);
  let buttonType: ComponentProps<"button">["type"] = stepperActions
    ? "submit"
    : "button";
  let decrementDisabled = disabled || readOnly || currentQuantity <= min;
  let incrementDisabled =
    disabled || readOnly || (max !== undefined && currentQuantity >= max);

  // Hydrogen projects the new line quantity through defaultValue. Wait for it
  // to change instead of animating a failed submit or a later rollback.
  useLayoutEffect(() => {
    let action = submittedStep.current;
    let input = inputRef.current;
    if (!action || !input || defaultValue === action.quantity) return;
    submittedStep.current = null;
    if (Math.sign(defaultValue - action.quantity) !== action.direction) return;

    let focused = document.activeElement;
    if (
      action.focusedButton?.disabled &&
      (focused === action.focusedButton || focused === document.body)
    ) {
      input.focus({ preventScroll: true });
    }
    animation.current = animateStep(input, action.direction, animation.current);
  }, [defaultValue]);

  function changeQuantity(direction: -1 | 1, button: HTMLButtonElement) {
    let input = inputRef.current;
    if (!input || disabled || readOnly) return;

    let current = Number.isFinite(currentQuantity) ? currentQuantity : min;
    let next = Number((current + direction * step).toFixed(12));
    let bounded = Math.min(
      max ?? Number.POSITIVE_INFINITY,
      Math.max(min, next),
    );
    if (bounded === current) return;

    let focused = button === document.activeElement;
    if (stepperActions) {
      if (input.validity.valid) {
        submittedStep.current = {
          quantity: current,
          direction,
          focusedButton: focused ? button : null,
        };
      }
      return;
    }

    if (focused && (direction === -1 ? bounded <= min : bounded === max)) {
      input.focus({ preventScroll: true });
    }
    setQuantity(String(bounded));
    animation.current = animateStep(input, direction, animation.current);
  }

  function normalizeQuantity(value: number) {
    let next = Number.isFinite(value) ? value : min;

    let bounded = Math.min(
      max ?? Number.POSITIVE_INFINITY,
      Math.max(min, next),
    );

    setQuantity(String(bounded));
  }

  return (
    <div
      className={cn(
        "flex",
        isCompact
          ? "w-[72px] items-center gap-1 rounded-md px-2 py-1.5 inset-ring-1 inset-ring-border-subtle"
          : cn(
              "items-start gap-2 px-4 py-3.5 inset-ring-1 inset-ring-text-main",
              variant === "square"
                ? "w-[171px] rounded-xs"
                : "w-[140px] rounded-md",
            ),
        "font-sans text-ui-base-medium tracking-normal text-text-main",
        className,
      )}
    >
      {!isCompact && (
        <button
          {...stepperActions?.decrease}
          type={buttonType}
          aria-label={decrementLabel}
          disabled={decrementDisabled}
          onClick={(event) => changeQuantity(-1, event.currentTarget)}
          className="flex w-4 shrink-0 items-center justify-center self-stretch border-0 bg-transparent p-0 enabled:cursor-pointer disabled:cursor-not-allowed"
        >
          <Icon name="minus" size={16} />
        </button>
      )}

      <input
        {...props}
        ref={(input) => {
          inputRef.current = input;
          if (typeof ref === "function") return ref(input);
          if (ref) ref.current = input;
        }}
        type="number"
        min={min}
        max={max}
        step={step}
        defaultValue={stepperActions ? defaultValue : undefined}
        value={stepperActions ? undefined : quantity}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(event) => {
          submittedStep.current = null;
          if (!stepperActions) setQuantity(event.currentTarget.value);
          onChange?.(event);
        }}
        onBlur={(event) => {
          if (!stepperActions && !readOnly && !disabled) {
            normalizeQuantity(event.currentTarget.valueAsNumber);
          }

          onBlur?.(event);
        }}
        className={cn(
          "block w-full min-w-0 flex-1 appearance-none rounded-none border-0 bg-transparent p-0 text-center outline-none font-inherit [font:inherit] [appearance:textfield] disabled:cursor-not-allowed [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
          isCompact ? "h-[17px]" : "h-[19px]",
        )}
      />

      {isCompact ? (
        <div className="flex shrink-0 flex-col gap-0.5">
          <button
            {...stepperActions?.increase}
            type={buttonType}
            aria-label={incrementLabel}
            disabled={incrementDisabled}
            onClick={(event) => changeQuantity(1, event.currentTarget)}
            className="flex h-[10px] w-3 items-center justify-center border-0 bg-transparent p-0 enabled:cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-primary"
          >
            <Image
              src="/icons/quantity-chevron-up.svg"
              alt=""
              width={12}
              height={12}
              className="shrink-0"
            />
          </button>
          <button
            {...stepperActions?.decrease}
            type={buttonType}
            aria-label={decrementLabel}
            disabled={decrementDisabled}
            onClick={(event) => changeQuantity(-1, event.currentTarget)}
            className="flex h-[10px] w-3 items-center justify-center border-0 bg-transparent p-0 enabled:cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-primary"
          >
            <Image
              src="/icons/quantity-chevron-down.svg"
              alt=""
              width={12}
              height={12}
              className="shrink-0"
            />
          </button>
        </div>
      ) : (
        <button
          {...stepperActions?.increase}
          type={buttonType}
          aria-label={incrementLabel}
          disabled={incrementDisabled}
          onClick={(event) => changeQuantity(1, event.currentTarget)}
          className="flex w-4 shrink-0 items-center justify-center self-stretch border-0 bg-transparent p-0 enabled:cursor-pointer disabled:cursor-not-allowed"
        >
          <Icon name="plus" size={16} />
        </button>
      )}
    </div>
  );
}
