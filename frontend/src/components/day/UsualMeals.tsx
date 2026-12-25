import { Plus } from "lucide-react"
import { useAddEntries, useDays, useDeleteEntry } from "@/api/queries"
import type { Entry } from "@/api/types"
import { Notice } from "@/components/Notice"
import { useToast } from "@/components/toast"
import { useToday } from "@/hooks/useToday"
import { clock } from "@/lib/date"
import { whole } from "@/lib/format"
import { usualMeals } from "@/lib/usual"

/** What the person eats often, with one tap and without AI. */
export function UsualMeals({ day }: { day: string }) {
  const today = useToday()
  const toast = useToast()
  const { days = [] } = useDays()
  const add = useAddEntries()
  const remove = useDeleteEntry()
  const meals = usualMeals(days)

  if (meals.length === 0) return null

  const addAgain = ({ id: _, ...meal }: Entry) =>
    add.mutate([{ ...meal, clientId: crypto.randomUUID(), date: day, time: day === today ? clock() : null }], {
      onSuccess: ([saved]) =>
        toast({ text: `${meal.title} added`, action: { label: "Undo", run: () => remove.mutate(saved.id) } }),
    })

  return (
    <section aria-labelledby="usual" className="flex min-w-0 flex-col gap-2">
      <h2 id="usual" className="text-lg">
        Usual meals
      </h2>
      {add.error && <Notice tone="bad">{add.error.message}</Notice>}
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {meals.map((meal) => (
          <li key={meal.id} className="shrink-0">
            <button
              type="button"
              disabled={add.isPending}
              onClick={() => addAgain(meal)}
              className="flex min-h-12 max-w-64 items-center gap-2 rounded-2xl border border-line-strong bg-card pr-4 pl-3 text-left active:bg-well disabled:opacity-50"
            >
              <Plus className="size-5 shrink-0 text-accent" aria-hidden />
              <span className="truncate font-medium">{meal.title}</span>
              <span className="number shrink-0 text-ink-2">{whole(meal.foodKcal ?? 0)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
