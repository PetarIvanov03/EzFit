import type { Day, Entry } from "@/api/types"

export interface DaySums {
  kcal: number
  protein: number
  carbs: number
  fats: number
  meals: number
  burned: number
  workouts: number
  /** Night and naps together; null when nothing was logged. */
  sleepMin: number | null
  /** Of the longest sleep: a nap has none that says anything. */
  sleepScore: number | null
}

const add = (entries: Entry[], pick: (entry: Entry) => number | null | undefined) =>
  entries.reduce((sum, entry) => sum + (pick(entry) ?? 0), 0)

export function sumDay({ entries }: Day): DaySums {
  const meals = entries.filter((e) => e.type === "meal")
  const workouts = entries.filter((e) => e.type === "activity")
  const sleeps = entries.filter((e) => e.type === "sleep")
  const longest = sleeps.toSorted((a, b) => (b.totalSleepMin ?? 0) - (a.totalSleepMin ?? 0)).at(0)

  return {
    kcal: add(meals, (e) => e.foodKcal),
    protein: add(meals, (e) => e.protein),
    carbs: add(meals, (e) => e.carbs),
    fats: add(meals, (e) => e.fats),
    meals: meals.length,
    burned: add(workouts, (e) => e.activityKcal),
    workouts: workouts.length,
    sleepMin: sleeps.length > 0 ? add(sleeps, (e) => e.totalSleepMin) : null,
    sleepScore: longest?.sleepScore ?? null,
  }
}

/** By the clock; what has no time comes first, in the order it was added. */
export const byTime = (entries: Entry[]) =>
  entries.toSorted((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.id - b.id)
