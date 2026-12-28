import { useId } from "react"

interface ChoiceProps<T extends string> {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  isLabelHidden?: boolean
  isColumn?: boolean
}

/** Two to five choices, side by side. */
export function Choice<T extends string>({ label, options, value, onChange, isLabelHidden, isColumn }: ChoiceProps<T>) {
  const name = useId()

  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5">
      <legend className={isLabelHidden ? "sr-only" : "mb-1.5 text-sm font-medium text-ink-2"}>{label}</legend>
      <div className={`flex gap-1 rounded-2xl bg-well p-1 ${isColumn ? "flex-col" : ""}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 flex-1 items-center justify-center rounded-xl px-2 text-center text-sm font-semibold text-ink-2 transition-colors has-checked:bg-card has-checked:text-ink has-checked:ring-1 has-checked:ring-line-strong has-focus-visible:outline-3 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              className="sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              name={name}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
