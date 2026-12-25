import { expect, test } from "vitest"
import type { Day } from "@/api/types"
import { usualMeals } from "@/lib/usual"

const day = (date: string, ...meals: [string, number][]): Day => ({
  date,
  entries: meals.map(([title, foodKcal], i) => ({ id: Number(date.slice(-2)) * 10 + i, date, type: "meal", title, foodKcal })),
})

test("the most frequent meals come first, with the numbers from the last time", () => {
  const meals = usualMeals([
    day("2026-12-25", ["Pizza", 900]),
    day("2026-12-24", ["Oats ", 420]),
    day("2026-12-23", ["oats", 380], ["Soup", 200]),
  ])
  expect(meals.map(({ title, foodKcal }) => [title, foodKcal])).toEqual([
    ["Oats ", 420],
    ["Pizza", 900],
    ["Soup", 200],
  ])
})

test("notes, workouts and meals without a name are left out", () => {
  expect(
    usualMeals([
      {
        date: "2026-12-25",
        entries: [
          { id: 1, date: "2026-12-25", type: "note", title: "Knee is fine" },
          { id: 2, date: "2026-12-25", type: "meal", foodKcal: 100 },
        ],
      },
    ]),
  ).toEqual([])
})
