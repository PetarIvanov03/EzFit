import { useId, type ComponentProps } from "react"

interface FieldProps extends Omit<ComponentProps<"input">, "onChange" | "value"> {
  label: string
  value: string
  onChange: (value: string) => void
  unit?: string
  hint?: string
  error?: string
}

/** The label stays above the field. 16 px text, or iPhones zoom in on it. */
export function Field({ label, value, onChange, unit, hint, error, className = "", ...rest }: FieldProps) {
  const id = useId()
  const note = error ?? hint

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="truncate text-sm font-medium text-ink-2">
        {label}
        {unit && <span className="text-ink-3"> {unit}</span>}
      </label>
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
