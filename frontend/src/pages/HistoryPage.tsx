import { useState, type KeyboardEvent } from "react"
import { ChevronRight } from "lucide-react"
import { Link } from "react-router-dom"
import { useDays, useGoals } from "@/api/queries"
import type { Day, Entry, Goals } from "@/api/types"
import { Button } from "@/components/Button"
import { buttonClass } from "@/components/buttonClass"
import { LastDays } from "@/components/history/LastDays"
import { EntryRow } from "@/components/entry/EntryRow"
import { EditSheet } from "@/components/entry/EditSheet"
import { Remaining } from "@/components/day/Remaining"
import { Notice } from "@/components/Notice"
import { usePageTitle } from "@/hooks/usePageTitle"
import { useToday } from "@/hooks/useToday"
import { longDay, shortDay, weekName, weekStart } from "@/lib/date"
import { byTime, sumDay } from "@/lib/day"
import { duration, plural, whole } from "@/lib/format"

export function HistoryPage() {
  usePageTitle("History · EzFit")
  const today = useToday()
  const { days, error, hasNextPage, fetchNextPage, isFetchingNextPage } = useDays()
  const goals = useGoals()

  const weeks = Object.entries(Object.groupBy(days ?? [], (day) => weekStart(day.date)))

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-8 lg:max-w-none xl:gap-6">
      <h1 className="text-3xl leading-tight">History</h1>

      {error && <Notice tone={days ? "care" : "bad"}>{error.message}</Notice>}
      {!days && !error && <div className="h-64 animate-pulse rounded-3xl bg-well" aria-label="Loading" />}

      {days?.length === 0 && (
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-line bg-card p-4 md:p-5">
          <p className="text-ink-2">The days you log will be here, with their calories, sleep and workouts.</p>
          <Link to="/" className={buttonClass("main")}>
            Start with today
          </Link>
        </div>
      )}

      {days && days.length > 0 && <LastDays days={days} goal={goals.data?.kcalTarget ?? null} today={today} />}

      <div className="flex flex-col gap-8 xl:hidden">
        {weeks.map(([monday, week]) => (
          <Week key={monday} name={weekName(monday, today)} days={week ?? []} today={today} />
        ))}
      </div>

      {days && days.length > 0 && <DaysTable weeks={weeks} goals={goals.data ?? null} today={today} />}

      {hasNextPage && (
        <Button onClick={() => void fetchNextPage()} isBusy={isFetchingNextPage}>
          Older days
        </Button>
      )}
    </div>
  )
}

/** Kcal a day, or null for a single day. Today is not over yet, so it would pull the average down. */
function averageKcal(days: Day[], today: string) {
  const eaten = days
    .filter((day) => day.date !== today)
    .map(sumDay)
    .filter((sums) => sums.meals > 0)
  return eaten.length > 1 ? eaten.reduce((sum, { kcal }) => sum + kcal, 0) / eaten.length : null
}

function Week({ name, days, today }: { name: string; days: Day[]; today: string }) {
  const average = averageKcal(days, today)

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg">{name}</h2>
        {average !== null && <p className="text-sm text-ink-3">{whole(average)} kcal a day</p>}
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-card">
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
      <Link
        to={day.date === today ? "/" : `/day/${day.date}`}
        className="flex min-h-16 items-center gap-3 py-2.5 pr-3 pl-4 hover:bg-well active:bg-well"
      >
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

/** On a computer: all the numbers of a day in one row, and the chosen day beside them. */
function DaysTable({ weeks, goals, today }: { weeks: [string, Day[] | undefined][]; goals: Goals | null; today: string }) {
  const days = weeks.flatMap(([, week]) => week ?? [])
  const [date, setDate] = useState(days[0]?.date)
  const chosen = days.find((day) => day.date === date) ?? days[0]

  const move = (e: KeyboardEvent<HTMLTableElement>) => {
    const to = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }[e.key]
    if (to === undefined || !chosen) return
    e.preventDefault()
    const next = days[Math.min(days.length - 1, Math.max(0, days.indexOf(chosen) + to))]
    if (!next) return
    setDate(next.date)
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-day="${next.date}"]`)?.focus()
  }

  if (!chosen) return null

  return (
    <div className="hidden grid-cols-[minmax(0,1fr)_22rem] items-start gap-8 xl:grid">
      <div className="overflow-hidden rounded-3xl border border-line bg-card">
        <table className="w-full text-sm whitespace-nowrap tabular-nums" onKeyDown={move}>
          <thead>
            <tr className="h-11 text-ink-2 *:px-3 *:first:pl-5 *:last:pr-5 *:font-semibold">
              <th className="text-left">Day</th>
              <th className="text-right">Kcal</th>
              <th className="text-right">Goal</th>
              <th className="text-right">Protein, g</th>
              <th className="text-right">Sleep</th>
              <th className="text-right">Workouts</th>
            </tr>
          </thead>
          {weeks.map(([monday, week = []]) => {
            const average = averageKcal(week, today)
            return (
              <tbody key={monday}>
                <tr className="h-9 bg-well *:px-5">
                  <th colSpan={6} scope="rowgroup" className="text-left font-bold">
                    {weekName(monday, today)}
                    {average !== null && <span className="ml-3 font-medium text-ink-2">{whole(average)} kcal a day</span>}
                  </th>
                </tr>
                {week.map((day) => (
                  <TableRow
                    key={day.date}
                    day={day}
                    goal={goals?.kcalTarget ?? null}
                    today={today}
                    isChosen={day === chosen}
                    onChoose={() => setDate(day.date)}
                  />
                ))}
              </tbody>
            )
          })}
        </table>
      </div>

      <ChosenDay key={chosen.date} day={chosen} goals={goals} today={today} />
    </div>
  )
}

function TableRow({
  day,
  goal,
  today,
  isChosen,
  onChoose,
}: {
  day: Day
  goal: number | null
  today: string
  isChosen: boolean
  onChoose: () => void
}) {
  const sums = sumDay(day)
  const over = goal !== null && sums.meals > 0 ? sums.kcal - goal : null

  return (
    <tr
      onClick={onChoose}
      className={`h-10 cursor-pointer border-t border-line *:px-3 *:first:pl-5 *:last:pr-5 ${isChosen ? "bg-accent-soft" : "hover:bg-well"}`}
    >
      <th scope="row" className="text-left font-semibold">
        {/* One stop for Tab; the arrows go through the days. */}
        <button
          type="button"
          data-day={day.date}
          aria-pressed={isChosen}
          tabIndex={isChosen ? 0 : -1}
          className="h-10 w-full text-left"
        >
          {day.date === today ? "Today" : shortDay(day.date)}
        </button>
      </th>
      <td className="number text-right font-semibold">{sums.meals > 0 ? whole(sums.kcal) : "–"}</td>
      <td className="number text-right text-ink-2">
        {over === null || day.date === today ? "–" : over > 0 ? `${whole(over)} over` : `${whole(-over)} under`}
      </td>
      <td className="number text-right">{sums.protein > 0 ? whole(sums.protein) : "–"}</td>
      <td className="number text-right">{sums.sleepMin === null ? "–" : duration(sums.sleepMin)}</td>
      <td className="number text-right">{sums.workouts > 0 ? sums.workouts : "–"}</td>
    </tr>
  )
}

function ChosenDay({ day, goals, today }: { day: Day; goals: Goals | null; today: string }) {
  const [opened, setOpened] = useState<Entry | null>(null)

  return (
    <aside aria-label={longDay(day.date, today)} className="sticky top-6 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg">{longDay(day.date, today)}</h2>
        <Link
          to={day.date === today ? "/" : `/day/${day.date}`}
          className="flex min-h-10 items-center font-semibold text-accent underline-offset-4 hover:underline"
        >
          Open
        </Link>
      </div>
      <Remaining sums={sumDay(day)} goals={goals} isToday={day.date === today} />
      <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-card">
        {byTime(day.entries).map((entry) => (
          <EntryRow key={entry.id} entry={entry} onOpen={() => setOpened(entry)} />
        ))}
      </ul>
      {opened && <EditSheet entry={opened} onClose={() => setOpened(null)} />}
    </aside>
  )
}
