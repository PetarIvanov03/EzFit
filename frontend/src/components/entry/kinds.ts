import { Dumbbell, Moon, StickyNote, Utensils } from "lucide-react"
import type { EntryData, EntryType } from "@/api/types"
import { decimal, duration, whole } from "@/lib/format"

export const kinds: Record<EntryType, { name: string; icon: typeof Moon }> = {
  meal: { name: "Food", icon: Utensils },
  activity: { name: "Workout", icon: Dumbbell },
  sleep: { name: "Sleep", icon: Moon },
  note: { name: "Note", icon: StickyNote },
}

const isGiven = (n: number | null | undefined): n is number => n !== null && n !== undefined

/** What the row of an entry says: a name, a line under it and one number. */
export function describe(entry: EntryData): { title: string; details: string; figure?: string; unit?: string } {
  const parts: string[] = []
  const add = (n: number | null | undefined, write: (n: number) => string) => {
    // Unbreakable inside, so that a narrow phone breaks the line between two facts and not in one.
    if (isGiven(n) && n > 0) parts.push(write(n).replaceAll(" ", "\u00a0"))
  }

  switch (entry.type) {
    case "meal":
      add(entry.protein, (n) => `${whole(n)} g protein`)
      add(entry.carbs, (n) => `${whole(n)} g carbs`)
      add(entry.fats, (n) => `${whole(n)} g fat`)
      return {
        title: entry.title ?? "Food",
        details: parts.join(" · "),
        ...(isGiven(entry.foodKcal) ? { figure: whole(entry.foodKcal), unit: "kcal" } : {}),
      }

    case "activity":
      add(entry.durationMin, duration)
      add(entry.distanceKm, (n) => `${decimal(n)} km`)
      add(entry.avgHr, (n) => `${n} bpm`)
      add(entry.steps, (n) => `${whole(n)} steps`)
      return {
        title: entry.title ?? "Workout",
        details: parts.join(" · "),
        ...(entry.activityKcal ? { figure: whole(entry.activityKcal), unit: "burned" } : {}),
      }

    case "sleep":
      add(entry.deepMin, (n) => `${duration(n)} deep`)
      add(entry.remMin, (n) => `${duration(n)} REM`)
      add(entry.lightMin, (n) => `${duration(n)} light`)
      return {
        title: `Slept ${duration(entry.totalSleepMin ?? 0)}`,
        details: parts.join(" · "),
        ...(isGiven(entry.sleepScore) ? { figure: whole(entry.sleepScore), unit: "score" } : {}),
      }

    case "note":
      return { title: entry.title ?? "Note", details: "" }
  }
}
