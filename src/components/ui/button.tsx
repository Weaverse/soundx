import Link from "@/components/storefront-link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "outlined" | "responsive";
type ButtonSize = "default" | "sm" | "icon";

type ButtonStyleProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Toggle the Secondary button's decorative border. */
  withBorder?: boolean;
};

export type ButtonProps = ButtonStyleProps &
  ((ComponentProps<"button"> & { href?: never }) | ComponentProps<typeof Link>);

export const BUTTON_INTERACTION =
  "transition-colors duration-(--motion-control-duration) ease-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-background";

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary-background text-primary-text not-disabled:hover:bg-primary-background-hover not-disabled:active:bg-primary-background-hover",
  secondary:
    "bg-secondary-background text-secondary-text not-disabled:hover:bg-secondary-background-hover not-disabled:hover:text-secondary-text-hover not-disabled:active:bg-secondary-background-hover not-disabled:active:text-secondary-text-hover",
  responsive:
    "max-md:bg-primary-background max-md:text-primary-text max-md:not-disabled:not-aria-disabled:hover:bg-primary-background-hover max-md:not-disabled:not-aria-disabled:active:bg-primary-background-hover md:bg-secondary-background md:text-secondary-text md:not-disabled:not-aria-disabled:hover:bg-secondary-background-hover md:not-disabled:not-aria-disabled:hover:text-secondary-text-hover md:not-disabled:not-aria-disabled:active:bg-secondary-background-hover md:not-disabled:not-aria-disabled:active:text-secondary-text-hover aria-disabled:cursor-not-allowed",
  outlined:
    "bg-transparent text-outlined-text inset-ring-2 inset-ring-outlined-border not-disabled:hover:inset-ring-outlined-border-hover not-disabled:hover:bg-outlined-background-hover not-disabled:hover:text-outlined-text-hover not-disabled:active:inset-ring-outlined-border-hover not-disabled:active:bg-outlined-background-hover not-disabled:active:text-outlined-text-hover",
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  icon: "p-2.5",
  default: "px-5 py-4",
  sm: "px-4 py-2.5",
};

export function Button({
  variant = "primary",
  size = "default",
  fullWidth = false,
  withBorder = true,
  className = "",
  children,
  ...props
}: ButtonProps) {
  let buttonClassName = cn(
    "inline-flex flex-none items-center justify-center gap-2 whitespace-nowrap rounded-button border-0",
    fullWidth ? "w-full" : "w-fit",
    "font-sans text-ui-base-medium tracking-normal",
    "cursor-pointer",
    BUTTON_INTERACTION,
    "disabled:cursor-not-allowed disabled:opacity-50",
    VARIANT_STYLES[variant],
    variant === "secondary" &&
      withBorder &&
      "inset-ring-2 inset-ring-secondary-border not-disabled:hover:inset-ring-secondary-border-hover not-disabled:active:inset-ring-secondary-border-hover",
    variant === "responsive" &&
      withBorder &&
      "md:inset-ring-2 md:inset-ring-secondary-border md:not-disabled:not-aria-disabled:hover:inset-ring-secondary-border-hover md:not-disabled:not-aria-disabled:active:inset-ring-secondary-border-hover",
    SIZE_STYLES[size],
    className,
  );

  if (props.href !== undefined) {
    return (
      <Link {...props} className={buttonClassName}>
        {children}
      </Link>
    );
  }

  let { type = "button", ...buttonProps } = props;
  return (
    <button {...buttonProps} type={type} className={buttonClassName}>
      {children}
    </button>
  );
}
