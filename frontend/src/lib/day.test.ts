import { expect, test } from "vitest"
import type { Entry } from "@/api/types"
import { byTime, sumDay } from "@/lib/day"

let id = 0
const entry = (data: Omit<Entry, "id" | "date">): Entry => ({ id: ++id, date: "2026-12-25", ...data })

test("a day adds up its meals, workouts and sleep", () => {
  const sums = sumDay({
    date: "2026-12-25",
    entries: [
      entry({ type: "meal", title: "Eggs", foodKcal: 310, protein: 19.4, carbs: 21, fats: 17 }),
      entry({ type: "meal", title: "Rice", foodKcal: 560, protein: 42, carbs: 66 }),
      entry({ type: "activity", title: "Running", durationMin: 30, activityKcal: 310 }),
      entry({ type: "sleep", totalSleepMin: 25 }),
      entry({ type: "sleep", totalSleepMin: 430, sleepScore: 82 }),
      entry({ type: "note", title: "Knee is fine" }),
    ],
  })

  expect(sums).toMatchObject({ kcal: 870, carbs: 87, fats: 17, meals: 2, burned: 310, workouts: 1 })
  expect(sums.protein).toBeCloseTo(61.4)
  expect(sums).toMatchObject({ sleepMin: 455, sleepScore: 82 })
})

test("no sleep is not zero minutes of sleep", () => {
  expect(sumDay({ date: "2026-12-25", entries: [] })).toMatchObject({ kcal: 0, sleepMin: null, sleepScore: null })
})

test("entries go by the clock, those without a time first", () => {
  const dinner = entry({ type: "meal", title: "Dinner", time: "19:30" })
  const sleep = entry({ type: "sleep", totalSleepMin: 400 })
  const breakfast = entry({ type: "meal", title: "Breakfast", time: "08:00" })
  expect(byTime([dinner, sleep, breakfast])).toEqual([sleep, breakfast, dinner])
})
