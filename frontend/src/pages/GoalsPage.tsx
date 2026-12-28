import { useState } from "react"
import { useGoals, useSaveGoals } from "@/api/queries"
import type { Goals } from "@/api/types"
import { Button } from "@/components/Button"
import { Choice } from "@/components/Choice"
import { NumberField } from "@/components/Field"
import { Fold } from "@/components/Fold"
import { Notice } from "@/components/Notice"
import { useToast } from "@/components/toast"
import { usePageTitle } from "@/hooks/usePageTitle"
import { whole } from "@/lib/format"
import { parseNumber } from "@/lib/number"
import { activityLevels, aims, suggestGoals } from "@/lib/suggestion"

export function GoalsPage() {
  usePageTitle("Goals · EzFit")
  const goals = useGoals()

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 lg:mx-0 lg:max-w-5xl">
      <div>
        <h1 className="text-3xl leading-tight">Goals</h1>
        <p className="text-ink-3">For one day. “Today” counts down from them.</p>
      </div>

      {goals.error && <Notice tone={goals.data === undefined ? "bad" : "care"}>{goals.error.message}</Notice>}
      {goals.data === undefined ? (
        !goals.error && <div className="h-64 animate-pulse rounded-3xl bg-well" aria-label="Loading" />
      ) : (
        <GoalsForm saved={goals.data} />
      )}
    </div>
  )
}

const text = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n))

function GoalsForm({ saved }: { saved: Goals | null }) {
  const toast = useToast()
  const save = useSaveGoals()
  const [form, setForm] = useState({
    kcalTarget: text(saved?.kcalTarget),
    proteinTarget: text(saved?.proteinTarget),
    carbsTarget: text(saved?.carbsTarget),
    fatsTarget: text(saved?.fatsTarget),
    age: text(saved?.age),
    weightKg: text(saved?.weightKg),
    heightCm: text(saved?.heightCm),
    gender: (saved?.gender ?? "female") as "female" | "male",
  })
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({})
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch })
  const field = (name: Exclude<keyof typeof form, "gender">) => ({
    value: form[name],
    error: errors[name],
    onChange: (value: string) => set({ [name]: value }),
  })

  const grams = {
    protein: parseNumber(form.proteinTarget, { whole: true }) ?? 0,
    carbs: parseNumber(form.carbsTarget, { whole: true }) ?? 0,
    fats: parseNumber(form.fatsTarget, { whole: true }) ?? 0,
  }
  const fromMacros = 4 * grams.protein + 4 * grams.carbs + 9 * grams.fats

  const submit = () => {
    const found: typeof errors = {}
    const read = (name: Exclude<keyof typeof form, "gender">, min: number, max: number, whole = true) => {
      const value = parseNumber(form[name], { whole })
      if (value === null) return null
      if (value === undefined || value < min || value > max) found[name] = `Between ${min} and ${max.toLocaleString("en-GB")}.`
      return value ?? null
    }

    const kcalTarget = read("kcalTarget", 800, 10000)
    if (kcalTarget === null) found.kcalTarget ??= "How many a day?"
    const goals = {
      kcalTarget: kcalTarget ?? 0,
      proteinTarget: read("proteinTarget", 0, 1000) ?? 0,
      carbsTarget: read("carbsTarget", 0, 1000) ?? 0,
      fatsTarget: read("fatsTarget", 0, 1000) ?? 0,
      age: read("age", 14, 120),
      weightKg: read("weightKg", 20, 500, false),
      heightCm: read("heightCm", 100, 250, false),
      gender: form.age || form.weightKg || form.heightCm ? form.gender : null,
    }

    setErrors(found)
    if (Object.keys(found).length === 0) save.mutate(goals, { onSuccess: () => toast({ text: "Goals saved" }) })
  }

  return (
    <form
      noValidate
      className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-8"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="flex flex-col gap-6 rounded-3xl border border-line bg-card p-4 md:p-5">
        <div className="flex flex-col gap-4">
          <NumberField label="Calories" whole {...field("kcalTarget")} />
          <div className="grid grid-cols-3 gap-3">
            <NumberField label="Protein" unit="g" whole {...field("proteinTarget")} />
            <NumberField label="Carbs" unit="g" whole {...field("carbsTarget")} />
            <NumberField label="Fat" unit="g" whole {...field("fatsTarget")} />
          </div>
          {fromMacros > 0 && <p className="text-sm text-ink-3">These grams make {whole(fromMacros)} kcal together.</p>}
        </div>

        {save.error && <Notice tone="bad">{save.error.message}</Notice>}
        <Button look="main" type="submit" isBusy={save.isPending}>
          Save goals
        </Button>
      </div>

      <Suggestion form={form} field={field} onChange={set} />
    </form>
  )
}

interface SuggestionProps {
  form: { age: string; weightKg: string; heightCm: string; gender: "female" | "male" }
  field: (name: "age" | "weightKg" | "heightCm") => { value: string; error?: string; onChange: (value: string) => void }
  onChange: (patch: Record<string, string>) => void
}

// On a computer there is room for it beside the goals.
const isWide = () => window.matchMedia("(min-width: 64rem)").matches

function Suggestion({ form, field, onChange }: SuggestionProps) {
  const [activity, setActivity] = useState<(typeof activityLevels)[number]["value"]>("1.375")
  const [aim, setAim] = useState<(typeof aims)[number]["value"]>("1")

  const age = parseNumber(form.age, { whole: true })
  const weightKg = parseNumber(form.weightKg)
  const heightCm = parseNumber(form.heightCm)
  const suggested =
    age && weightKg && heightCm && age >= 14 && weightKg >= 20 && heightCm >= 100
      ? suggestGoals({ gender: form.gender, age, weightKg, heightCm }, Number(activity), Number(aim))
      : null

  return (
    <Fold title="Not sure? Get a suggestion" startsOpen={isWide()}>
      <div className="flex flex-col gap-4">
        <Choice
          label="Formula for"
          options={[
            { value: "female", label: "Women" },
            { value: "male", label: "Men" },
          ]}
          value={form.gender}
          onChange={(gender) => onChange({ gender })}
        />
        <div className="grid grid-cols-3 gap-3">
          <NumberField label="Age" whole {...field("age")} />
          <NumberField label="Weight" unit="kg" {...field("weightKg")} />
          <NumberField label="Height" unit="cm" {...field("heightCm")} />
        </div>
        <Choice label="A usual week" isColumn options={activityLevels} value={activity} onChange={setActivity} />
        <Choice label="Weight" options={aims} value={aim} onChange={setAim} />

        {suggested ? (
          <div className="flex flex-col gap-3">
            <p>
              <span className="number text-2xl font-semibold">{whole(suggested.kcalTarget)}</span> kcal ·{" "}
              {suggested.proteinTarget} g protein · {suggested.carbsTarget} g carbs · {suggested.fatsTarget} g fat
            </p>
            <Button
              onClick={() =>
                onChange({
                  kcalTarget: String(suggested.kcalTarget),
                  proteinTarget: String(suggested.proteinTarget),
                  carbsTarget: String(suggested.carbsTarget),
                  fatsTarget: String(suggested.fatsTarget),
                })
              }
            >
              Fill these in
            </Button>
          </div>
        ) : (
          <p className="text-sm text-ink-3">Fill in age, weight and height to see it.</p>
        )}
        <p className="text-sm text-ink-3">
          An estimate from the Mifflin–St Jeor formula, not medical advice. If you are pregnant, ill or under 18, ask a doctor.
        </p>
      </div>
    </Fold>
  )
}
