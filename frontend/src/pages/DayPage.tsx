import { ChevronLeft, ChevronRight, Dumbbell, Moon } from "lucide-react"
import { useState } from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { useDay, useGoals } from "@/api/queries"
import type { Entry } from "@/api/types"
import { Button } from "@/components/Button"
import { ComposerBox } from "@/components/composer/ComposerBox"
import { Remaining } from "@/components/day/Remaining"
import { UsualMeals } from "@/components/day/UsualMeals"
import { EditSheet } from "@/components/entry/EditSheet"
import { EntryRow } from "@/components/entry/EntryRow"
import { Notice } from "@/components/Notice"
import { usePageTitle } from "@/hooks/usePageTitle"
import { useToday } from "@/hooks/useToday"
import { addDays, dayName, isIsoDate, longDay } from "@/lib/date"
import { byTime, sumDay } from "@/lib/day"
import { duration, plural, whole } from "@/lib/format"
import { NotFoundPage } from "@/pages/NotFoundPage"

/** Today at "/", any other day at "/day/2026-12-24". */
export function DayPage() {
  const { date } = useParams()
  const today = useToday()

  if (date !== undefined && !isIsoDate(date)) return <NotFoundPage />
  if (date !== undefined && date >= today) return <Navigate to="/" replace />
  return <DayView key={date ?? today} date={date ?? today} today={today} />
}

function DayView({ date, today }: { date: string; today: string }) {
  const { day, ...days } = useDay(date)
  const goals = useGoals()
  const [opened, setOpened] = useState<Entry | null>(null)
  const isToday = date === today
  usePageTitle(`${dayName(date, today)} · EzFit`)

  const sums = day && sumDay(day)
  const isReady = sums !== undefined && goals.data !== undefined
  const error = days.error ?? goals.error
  const tryAgain = () => {
    void days.refetch()
    void goals.refetch()
  }

  return (
    // The order in the page is that of the phone: numbers, field, list. On a computer the numbers stand on the right.
    <div className="grid gap-4 md:grid-cols-2 md:grid-rows-[auto_auto_1fr] md:gap-x-8 md:gap-y-6 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-4 md:col-span-2">
        <DayHeader date={date} today={today} />

        {error && (
          <Notice tone={isReady ? "care" : "bad"}>
            {error.message}{" "}
            <button type="button" className="min-h-11 font-bold underline underline-offset-4" onClick={tryAgain}>
              Try again
            </button>
          </Notice>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-2">
        {isReady ? (
          <Remaining sums={sums} goals={goals.data} isToday={isToday} />
        ) : (
          !error && <div className="h-60 animate-pulse rounded-3xl bg-well" aria-label="Loading" />
        )}

        {sums && (sums.sleepMin !== null || sums.workouts > 0) && (
          <ul className="flex flex-col gap-2 px-1 text-ink-2">
            {sums.sleepMin !== null && (
              <li className="flex items-center gap-2.5">
                <Moon className="size-5 shrink-0 text-ink-3" aria-hidden />
                Slept {duration(sums.sleepMin)}
                {sums.sleepScore !== null && ` · score ${sums.sleepScore}`}
              </li>
            )}
            {sums.workouts > 0 && (
              <li className="flex items-center gap-2.5">
                <Dumbbell className="size-5 shrink-0 text-ink-3" aria-hidden />
                {plural(sums.workouts, "workout")}
                {sums.burned > 0 && ` · ${whole(sums.burned)} kcal burned`}
              </li>
            )}
          </ul>
        )}

        <div className="mt-2 max-lg:hidden">
          <UsualMeals day={date} isColumn />
        </div>
      </div>

      <div className="min-w-0 md:col-start-1 md:row-start-3 lg:row-start-2">
        <ComposerBox day={date} isReady={isToday} />
      </div>

      <div className="flex min-w-0 flex-col gap-7 max-md:pt-3 md:col-start-2 md:row-span-2 md:row-start-2 lg:col-start-1 lg:row-span-1 lg:row-start-3">
        <div className="lg:hidden">
          <UsualMeals day={date} />
        </div>

        {day && (
          <section aria-labelledby="entries" className="flex flex-col gap-2">
            <h2 id="entries" className="text-lg">
              {isToday ? "So far today" : "On this day"}
            </h2>
            {day.entries.length === 0 ? (
              <p className="rounded-3xl border border-line bg-card p-4 text-ink-2">
                {isToday ? "Nothing yet. Write what you had for breakfast, or add it by hand." : "Nothing was logged."}
              </p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-card">
                {byTime(day.entries).map((entry) => (
                  <EntryRow key={entry.id} entry={entry} onOpen={() => setOpened(entry)} />
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      {opened && <EditSheet entry={opened} onClose={() => setOpened(null)} />}
    </div>
  )
}

function DayHeader({ date, today }: { date: string; today: string }) {
  const next = addDays(date, 1)
  const arrow = "inline-flex size-12 items-center justify-center rounded-2xl text-ink-2 hover:bg-well active:bg-well"

  return (
    <header className="flex items-center justify-between gap-2 md:justify-start md:gap-6">
      <div className="min-w-0">
        <h1 className="text-3xl leading-tight">{dayName(date, today)}</h1>
        <p className="text-ink-3">{longDay(date, today)}</p>
      </div>
      <nav aria-label="Days" className="-mr-3 flex md:mr-0">
        <Link to={`/day/${addDays(date, -1)}`} aria-label="The day before" className={arrow}>
          <ChevronLeft className="size-6" />
        </Link>
        {date === today ? (
          <Button look="quiet" aria-label="The next day" className="size-12 px-0! text-ink-2!" disabled>
            <ChevronRight className="size-6" />
          </Button>
        ) : (
          <Link to={next === today ? "/" : `/day/${next}`} aria-label="The next day" className={arrow}>
            <ChevronRight className="size-6" />
          </Link>
        )}
      </nav>
    </header>
  )
}
