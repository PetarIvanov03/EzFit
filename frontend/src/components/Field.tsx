import { useId, useState, type ComponentProps, type ReactNode } from "react"

interface FieldProps extends Omit<ComponentProps<"input">, "onChange" | "value"> {
  label: string
  value: string
  onChange: (value: string) => void
  unit?: string
  hint?: string
  error?: string
  /** A small button at the right end of the label. */
  action?: ReactNode
}

/** The label stays above the field. 16 px text, or iPhones zoom in on it. */
export function Field({ label, value, onChange, unit, hint, error, action, className = "", ...rest }: FieldProps) {
  const id = useId()
  const note = error ?? hint

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="truncate text-sm font-medium text-ink-2">
          {label}
          {unit && <span className="text-ink-3"> {unit}</span>}
        </label>
        {action}
      </div>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        className="h-12 w-full min-w-0 rounded-xl border border-line-strong bg-card px-3 text-base text-ink aria-invalid:border-2 aria-invalid:border-bad"
        {...rest}
      />
      {note && (
        <p id={`${id}-note`} className={`text-sm ${error ? "font-medium text-bad" : "text-ink-3"}`}>
          {note}
        </p>
      )}
    </div>
  )
}

export function NumberField({ whole, ...rest }: FieldProps & { whole?: boolean }) {
  return <Field inputMode={whole ? "numeric" : "decimal"} autoComplete="off" {...rest} />
}

export function EmailField(props: Pick<FieldProps, "value" | "onChange">) {
  return <Field label="E-mail" type="email" name="email" autoComplete="username" required maxLength={256} {...props} />
}

interface PasswordFieldProps extends Pick<FieldProps, "label" | "value" | "onChange"> {
  /** A new password has rules, the current one only has to be right. */
  isNew?: boolean
}

export function PasswordField({ isNew = false, ...rest }: PasswordFieldProps) {
  const [isShown, setIsShown] = useState(false)

  return (
    <Field
      type={isShown ? "text" : "password"}
      name={isNew ? "new-password" : "password"}
      autoComplete={isNew ? "new-password" : "current-password"}
      autoCapitalize="none"
      spellCheck={false}
      required
      minLength={isNew ? 15 : undefined}
      maxLength={200}
      hint={isNew ? "At least 15 characters. A few random words are easy to remember." : undefined}
      action={
        <button
          type="button"
          aria-label={isShown ? "Hide password" : "Show password"}
          className="-my-3 -mr-2 flex min-h-11 items-center rounded-xl px-2 text-sm font-semibold text-accent"
          onClick={() => setIsShown(!isShown)}
        >
          {isShown ? "Hide" : "Show"}
        </button>
      }
      {...rest}
    />
  )
}
