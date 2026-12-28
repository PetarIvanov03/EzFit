import { useState } from "react"
import type { Day } from "@/api/types"
import { addDays, shortDay, toDate } from "@/lib/date"
import { sumDay } from "@/lib/day"
import { whole } from "@/lib/format"

const DAYS = 14
const HEIGHT = 132

/**
 * Calories of the last two weeks against the goal. The line above the bars says the exact number of the
 * chosen day; the list under the chart has them all.
 */
export function LastDays({ days, goal, today }: { days: Day[]; goal: number | null; today: string }) {
  const [chosen, setChosen] = useState<string | null>(null)

  const bars = Array.from({ length: DAYS }, (_, i) => {
    const date = addDays(today, i - DAYS + 1)
    const day = days.find((d) => d.date === date)
    const sums = day && sumDay(day)
    return { date, kcal: sums && sums.meals > 0 ? sums.kcal : null }
  })

  const logged = bars.filter((bar) => bar.kcal !== null && bar.date !== today)
  if (bars.every((bar) => bar.kcal === null)) return null

  const average = logged.length > 0 ? logged.reduce((sum, bar) => sum + (bar.kcal ?? 0), 0) / logged.length : null
  const top = Math.max(goal ?? 0, ...bars.map((bar) => bar.kcal ?? 0)) * 1.08
  const chosenBar = bars.find((bar) => bar.date === chosen)

  return (
    <section aria-labelledby="last-days" className="flex flex-col gap-3 rounded-3xl border border-line bg-card p-4 md:p-5">
      <div>
        <h2 id="last-days" className="text-lg">
          Last two weeks
        </h2>
        <p className="text-ink-2" aria-live="polite">
          {chosenBar
            ? `${chosenBar.date === today ? "Today so far" : shortDay(chosenBar.date)}: ${chosenBar.kcal === null ? "nothing logged" : `${whole(chosenBar.kcal)} kcal`}`
            : average !== null
              ? `${whole(average)} kcal a day on average`
              : "Kcal a day"}
        </p>
      </div>

      <div className="relative" style={{ height: HEIGHT }} onPointerLeave={() => setChosen(null)}>
        {goal !== null && (
          <div className="absolute inset-x-0 border-t border-dashed border-line-strong" style={{ bottom: (goal / top) * HEIGHT }}>
            <span className="absolute right-0 bottom-0.5 rounded bg-card/80 px-1 text-xs text-ink-3">goal {whole(goal)}</span>
          </div>
        )}
        <div className="flex h-full items-end gap-0.5 border-b border-line-strong">
          {bars.map(({ date, kcal }) => (
            <button
              key={date}
              type="button"
              aria-label={`${shortDay(date)}: ${kcal === null ? "nothing logged" : `${whole(kcal)} kcal`}`}
              aria-pressed={chosen === date}
              onPointerEnter={() => setChosen(date)}
              onFocus={() => setChosen(date)}
              onClick={() => setChosen(date)}
              className="group flex h-full flex-1 items-end justify-center"
            >
              <span
                className={`w-full max-w-5 xl:max-w-9 rounded-t-md transition-opacity ${date === today ? "bg-accent/45" : "bg-accent"} ${chosen !== null && chosen !== date ? "opacity-50" : ""}`}
                style={{ height: kcal === null ? 0 : Math.max(3, (kcal / top) * HEIGHT) }}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="-mt-2 flex gap-0.5 text-xs text-ink-3" aria-hidden>
        {bars.map(({ date }) => (
          <span key={date} className="flex-1 text-center">
            {toDate(date).toLocaleDateString("en-GB", { weekday: "narrow" })}
          </span>
        ))}
      </div>
    </section>
  )
}
