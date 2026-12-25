import { ChevronRight } from "lucide-react"
import { Link } from "react-router-dom"
import { useDays, useGoals } from "@/api/queries"
import type { Day } from "@/api/types"
import { Button } from "@/components/Button"
import { LastDays } from "@/components/history/LastDays"
import { Notice } from "@/components/Notice"
import { usePageTitle } from "@/hooks/usePageTitle"
import { useToday } from "@/hooks/useToday"
import { shortDay, weekName, weekStart } from "@/lib/date"
import { sumDay } from "@/lib/day"
import { duration, plural, whole } from "@/lib/format"

export function HistoryPage() {
  usePageTitle("History · EzFit")
  const today = useToday()
  const { days, error, hasNextPage, fetchNextPage, isFetchingNextPage } = useDays()
  const goals = useGoals()

  const weeks = Object.entries(Object.groupBy(days ?? [], (day) => weekStart(day.date)))

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-8">
      <h1 className="text-3xl leading-tight">History</h1>

      {error && <Notice tone={days ? "care" : "bad"}>{error.message}</Notice>}
      {!days && !error && <div className="h-64 animate-pulse rounded-3xl bg-well" aria-label="Loading" />}

      {days?.length === 0 && (
        <p className="text-ink-2">
          The days you log will be here.{" "}
          <Link to="/" className="font-semibold text-accent underline underline-offset-4">
            Start with today
          </Link>
        </p>
      )}

      {days && days.length > 0 && <LastDays days={days} goal={goals.data?.kcalTarget ?? null} today={today} />}

      {weeks.map(([monday, week]) => (
        <Week key={monday} name={weekName(monday, today)} days={week ?? []} today={today} />
      ))}

      {hasNextPage && (
        <Button onClick={() => void fetchNextPage()} isBusy={isFetchingNextPage}>
          Older days
        </Button>
      )}
    </div>
  )
}

function Week({ name, days, today }: { name: string; days: Day[]; today: string }) {
  // Today is not over yet, so it would pull the average down.
  const eaten = days.filter((day) => day.date !== today).map(sumDay).filter((sums) => sums.meals > 0)
  const average = eaten.reduce((sum, { kcal }) => sum + kcal, 0) / eaten.length

  return (
    <section className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg">{name}</h2>
        {eaten.length > 1 && <p className="text-sm text-ink-3">{whole(average)} kcal a day</p>}
      </div>
      <ul className="divide-y divide-line">
        {days.map((day) => (
          <DayRow key={day.date} day={day} today={today} />
        ))}
      </ul>
    </section>
  )
}

function DayRow({ day, today }: { day: Day; today: string }) {
  const sums = sumDay(day)
  const details = [
    sums.protein > 0 && `${whole(sums.protein)} g protein`,
    sums.sleepMin !== null && `${duration(sums.sleepMin)} sleep`,
    sums.workouts > 0 && plural(sums.workouts, "workout"),
  ]
    .filter((detail) => detail !== false)
    // A line can break between the parts, not inside "1 workout".
    .map((detail) => detail.replaceAll(" ", "\u00a0"))

  return (
    <li>
      <Link to={day.date === today ? "/" : `/day/${day.date}`} className="flex min-h-16 items-center gap-3 py-2.5 active:bg-well">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{day.date === today ? "Today" : shortDay(day.date)}</span>
          {details.length > 0 && <span className="block text-sm text-ink-3">{details.join(" · ")}</span>}
        </span>
        <span className="number text-xl tabular-nums">{sums.meals > 0 ? whole(sums.kcal) : "–"}</span>
        <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
      </Link>
    </li>
  )
}
