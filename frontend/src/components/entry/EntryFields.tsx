import { useState, type ReactNode } from "react"
import { Choice } from "@/components/Choice"
import { Field, NumberField } from "@/components/Field"
import { scaleMeal, type EntryForm, type FormErrors } from "@/lib/entryForm"

interface EntryFieldsProps {
  form: EntryForm
  errors: FormErrors
  onChange: (patch: Partial<EntryForm>) => void
  today: string
  /** For what the AI or an earlier entry has filled in; useless next to empty fields. */
  hasPortion?: boolean
}

/** The same fields for a draft, a new entry and an old one. */
export function EntryFields({ form, errors, onChange, today, hasPortion = true }: EntryFieldsProps) {
  const field = (name: keyof EntryForm) => ({
    value: form[name],
    error: errors[name],
    onChange: (value: string) => onChange({ [name]: value }),
  })

  const when = (dateLabel = "Day") => (
    <div className="grid grid-cols-2 gap-3">
      <Field label={dateLabel} type="date" max={today} {...field("date")} />
      {form.type !== "sleep" && <Field label="Time" type="time" {...field("time")} />}
    </div>
  )

  switch (form.type) {
    case "meal":
      return (
        <div className="flex flex-col gap-4">
          <Field label="What" placeholder="Chicken with rice" maxLength={200} {...field("title")} />
          <div className="grid grid-cols-4 gap-2">
            <NumberField label="Calories" whole {...field("foodKcal")} />
            <NumberField label="Protein" unit="g" {...field("protein")} />
            <NumberField label="Carbs" unit="g" {...field("carbs")} />
            <NumberField label="Fat" unit="g" {...field("fats")} />
          </div>
          {hasPortion && <Portion form={form} onChange={onChange} />}
          {when()}
        </div>
      )

    case "activity":
      return (
        <div className="flex flex-col gap-4">
          <Field label="What" placeholder="Running" maxLength={200} {...field("title")} />
          <div className="grid grid-cols-3 gap-2">
            <NumberField label="Minutes" whole {...field("durationMin")} />
            <NumberField label="Calories" whole {...field("activityKcal")} />
            <NumberField label="Distance" unit="km" {...field("distanceKm")} />
          </div>
          <More isOpen={Boolean(form.avgHr || form.maxHr || form.elevationM || form.steps)}>
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Average heart rate" whole {...field("avgHr")} />
              <NumberField label="Highest heart rate" whole {...field("maxHr")} />
              <NumberField label="Climb" unit="m" whole {...field("elevationM")} />
              <NumberField label="Steps" whole {...field("steps")} />
            </div>
          </More>
          {when()}
        </div>
      )

    case "sleep":
      return (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-2">
            <NumberField label="Hours" whole {...field("sleepHours")} />
            <NumberField label="Minutes" whole {...field("sleepMinutes")} />
            <NumberField label="Score" whole placeholder="0–100" {...field("sleepScore")} />
          </div>
          <More isOpen={Boolean(form.deepMin || form.remMin || form.lightMin)}>
            <div className="grid grid-cols-3 gap-2">
              <NumberField label="Deep" unit="min" whole {...field("deepMin")} />
              <NumberField label="REM" unit="min" whole {...field("remMin")} />
              <NumberField label="Light" unit="min" whole {...field("lightMin")} />
            </div>
          </More>
          {when("The day you woke up")}
        </div>
      )

    case "note":
      return (
        <div className="flex flex-col gap-4">
          <Field label="Note" placeholder="Knee felt fine after the run" maxLength={200} {...field("title")} />
          {when()}
        </div>
      )
  }
}

const portions = [
  { value: "0.5", label: "½" },
  { value: "1", label: "1" },
  { value: "1.5", label: "1½" },
  { value: "2", label: "2" },
] as const

// Counts from the numbers of one portion, so that ½ after 2 is half of the meal and not the same meal.
function Portion({ form, onChange }: Pick<EntryFieldsProps, "form" | "onChange">) {
  const [state, setState] = useState({ base: form, portion: "1", shown: form })
  const isEdited = (["foodKcal", "protein", "carbs", "fats"] as const).some((name) => form[name] !== state.shown[name])
  const base = isEdited ? form : state.base

  return (
    <Choice
      label="Portion"
      options={portions}
      value={isEdited ? "1" : (state.portion as (typeof portions)[number]["value"])}
      onChange={(portion) => {
        const scaled = { ...form, ...scaleMeal(base, Number(portion)) }
        setState({ base, portion, shown: scaled })
        onChange(scaled)
      }}
    />
  )
}

function More({ isOpen, children }: { isOpen: boolean; children: ReactNode }) {
  // Only at the start: emptying the last field must not close it in the middle of the typing.
  const [startsOpen] = useState(isOpen)

  return (
    <details open={startsOpen}>
      <summary className="flex min-h-11 items-center font-semibold text-accent">More details</summary>
      <div className="pt-1">{children}</div>
    </details>
  )
}
