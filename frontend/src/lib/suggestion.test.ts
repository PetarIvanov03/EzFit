import { expect, test } from "vitest"
import { suggestGoals } from "@/lib/suggestion"

const man = { gender: "male", age: 30, weightKg: 80, heightCm: 180 } as const

test("Mifflin–St Jeor for a day of sitting", () => {
  // 10 × 80 + 6.25 × 180 − 5 × 30 + 5 = 1780 at rest
  expect(suggestGoals(man, 1.2, 1).kcalTarget).toBe(2140)
})

test("the grams make the calories", () => {
  const goals = suggestGoals(man, 1.55, 0.85)
  const kcal = 4 * goals.proteinTarget + 4 * goals.carbsTarget + 9 * goals.fatsTarget
  expect(Math.abs(kcal - goals.kcalTarget)).toBeLessThan(25)
})

test("it never suggests eating too little", () => {
  const small = { gender: "female", age: 70, weightKg: 45, heightCm: 150 } as const
  expect(suggestGoals(small, 1.2, 0.85).kcalTarget).toBe(1200)
})
