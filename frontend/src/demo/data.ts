import type { DatedEntry, EntryData, Goals } from "@/api/types"
import { addDays } from "@/lib/date"

// A made-up person. No randomness: the demo looks the same for everybody who opens it on the same day.

export const demoGoals: Goals = {
  kcalTarget: 2100,
  proteinTarget: 130,
  carbsTarget: 225,
  fatsTarget: 75,
  age: 34,
  weightKg: 74,
  heightCm: 176,
  gender: "male",
}

const meal = (title: string, foodKcal: number, protein: number, carbs: number, fats: number): EntryData => ({
  type: "meal",
  title,
  foodKcal,
  protein,
  carbs,
  fats,
})

const breakfasts = [
  meal("Oats with banana", 420, 14, 72, 9),
  meal("Two eggs and toast", 370, 22, 30, 18),
  meal("Oats with banana", 420, 14, 72, 9),
  meal("Banitsa with ayran", 520, 17, 46, 29),
]
const lunches = [
  meal("Chicken with rice", 590, 46, 68, 14),
  meal("Lentil soup with bread", 480, 24, 72, 10),
  meal("Beef stew with potatoes", 620, 42, 52, 27),
  meal("Chicken with rice", 590, 46, 68, 14),
  meal("Tuna salad", 430, 35, 18, 24),
]
const snacks = [
  meal("Greek yoghurt with honey", 185, 15, 20, 5),
  meal("Apple and almonds", 240, 6, 25, 13),
  meal("Protein bar", 225, 20, 21, 7),
]
const dinners = [
  meal("Salmon, potatoes and salad", 630, 40, 48, 31),
  meal("Shopska salad and grilled chicken", 530, 47, 14, 32),
  meal("Pasta with tomato sauce", 680, 23, 112, 15),
  meal("Omelette with cheese", 510, 33, 6, 39),
  meal("Pizza Margherita", 810, 34, 98, 31),
]
const workouts = [
  { type: "activity", title: "Running", durationMin: 34, activityKcal: 360, distanceKm: 5.8, avgHr: 148, maxHr: 171 },
  { type: "activity", title: "Gym", durationMin: 55, activityKcal: 320, avgHr: 118, maxHr: 152 },
  { type: "activity", title: "Long walk", durationMin: 70, activityKcal: 270, distanceKm: 5.6, steps: 7900 },
  { type: "activity", title: "Cycling", durationMin: 75, activityKcal: 520, distanceKm: 24.3, elevationM: 310, avgHr: 134 },
] satisfies EntryData[]

const DAYS = 38
// Nobody logs every single day.
const missed = new Set([12, 23, 24])

/** Five weeks up to this minute: what is later today has not happened yet. */
export function makeEntries(today: string, now: string): DatedEntry[] {
  const entries: DatedEntry[] = []

  for (let back = DAYS; back >= 0; back--) {
    if (missed.has(back)) continue
    const date = addDays(today, -back)
    const add = (time: string | null, data: EntryData) => {
      if (back > 0 || time === null || time <= now) entries.push({ ...data, date, time })
    }

    const deepMin = 90 - ((back * 13) % 34)
    const remMin = 104 - ((back * 17) % 31)
    const lightMin = 268 - ((back * 29) % 66)
    add(null, { type: "sleep", totalSleepMin: deepMin + remMin + lightMin, deepMin, remMin, lightMin, sleepScore: 86 - ((back * 7) % 19) })

    // Early in the morning breakfast has no time yet, so that today is never empty.
    add(back === 0 && now < "08:10" ? null : "08:10", breakfasts[back % breakfasts.length])
    add("13:05", lunches[back % lunches.length])
    add("16:40", snacks[back % snacks.length])
    if (back % 5 !== 3) add("18:10", workouts[back % workouts.length])
    add("19:45", dinners[back % dinners.length])
  }

  return entries
}
