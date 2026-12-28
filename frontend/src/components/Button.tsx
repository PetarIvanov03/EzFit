import type { ComponentProps } from "react"
import { buttonClass, type ButtonLook } from "@/components/buttonClass"

interface ButtonProps extends ComponentProps<"button"> {
  look?: ButtonLook
  isBusy?: boolean
}

export function Button({
  look = "plain",
  isBusy = false,
  type = "button",
  className = "",
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={`${buttonClass(look)} ${className}`} disabled={disabled || isBusy} aria-busy={isBusy} {...rest}>
      {isBusy && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {children}
    </button>
  )
}

/** A button that is only an icon; `label` is its name for screen readers. */
export function IconButton({ label, className = "", ...rest }: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-12 shrink-0 items-center justify-center rounded-2xl text-ink-2 hover:bg-well active:bg-well disabled:opacity-30 ${className}`}
      {...rest}
    />
  )
}
