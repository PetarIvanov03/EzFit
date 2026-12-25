import type { Day, Entry } from "@/api/types"

/**
 * The meals a person repeats, for adding with one tap. The most frequent come first, then the
 * latest. The numbers are those from the last time, because portions change.
 */
export function usualMeals(days: Day[], limit = 8): Entry[] {
  const meals = new Map<string, { last: Entry; times: number }>()

  for (const day of days.toSorted((a, b) => b.date.localeCompare(a.date))) {
    for (const entry of day.entries) {
      const name = entry.title?.trim().toLocaleLowerCase()
      if (entry.type !== "meal" || !name) continue

      const known = meals.get(name)
      if (known) known.times += 1
      else meals.set(name, { last: entry, times: 1 })
    }
  }

  return [...meals.values()]
    .toSorted((a, b) => b.times - a.times || b.last.date.localeCompare(a.last.date))
    .slice(0, limit)
    .map((meal) => meal.last)
}
