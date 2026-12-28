import { Link } from "react-router-dom"
import type { Goals } from "@/api/types"
import { Meter } from "@/components/Meter"
import type { DaySums } from "@/lib/day"
import { whole } from "@/lib/format"

/** The one answer the app is for. */
export function Remaining({ sums, goals, isToday }: { sums: DaySums; goals: Goals | null; isToday: boolean }) {
  if (!goals) {
    return (
      <section className="glow flex flex-col gap-3 rounded-3xl border border-line p-4 md:p-5">
        <BigNumber label={isToday ? "Eaten today" : "Eaten"} value={sums.kcal} />
        <p className="text-ink-2">
          <Link to="/goals" className="font-semibold text-accent underline underline-offset-4">
            Set a daily goal
          </Link>{" "}
          to see how much is left.
        </p>
      </section>
    )
  }

  const left = goals.kcalTarget - sums.kcal

  return (
    <section className="glow flex flex-col gap-3 rounded-3xl border border-line p-4 md:gap-4 md:p-5">
      <div className="flex flex-col gap-2">
        <BigNumber label={left < 0 ? "Over the goal" : isToday ? "Left today" : "Under the goal"} value={Math.abs(left)} />
        <Meter label="Calories" value={sums.kcal} goal={goals.kcalTarget} />
        <p className="text-sm text-ink-2">
          {whole(sums.kcal)} eaten of {whole(goals.kcalTarget)}
        </p>
      </div>

      <dl className="grid grid-cols-3 gap-3">
        <Macro name="Protein" value={sums.protein} goal={goals.proteinTarget} />
        <Macro name="Carbs" value={sums.carbs} goal={goals.carbsTarget} />
        <Macro name="Fat" value={sums.fats} goal={goals.fatsTarget} />
      </dl>
    </section>
  )
}

function BigNumber({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="font-medium text-ink-2">{label}</p>
      <p className="flex items-baseline gap-2">
        <span className="number text-6xl leading-none font-bold tracking-tight md:text-7xl">{whole(value)}</span>
        <span className="text-xl font-medium text-ink-2">kcal</span>
      </p>
    </div>
  )
}

function Macro({ name, value, goal }: { name: string; value: number; goal: number }) {
  const left = Math.round(goal - value)
  // Goals only for calories are fine: then this is what was eaten.
  const hasGoal = goal > 0

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-sm text-ink-3">{name}</dt>
      <dd className="flex flex-col gap-1.5">
        <span className="font-semibold">
          <span className="number text-xl">{whole(hasGoal ? Math.abs(left) : value)}</span> g {hasGoal && (left < 0 ? "over" : "left")}
        </span>
        {hasGoal && <Meter label={name} value={value} goal={goal} isThin />}
      </dd>
    </div>
  )
}
