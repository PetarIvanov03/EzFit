import type { Goals } from "@/api/types"

export const activityLevels = [
  { value: "1.2", label: "Mostly sitting" },
  { value: "1.375", label: "On my feet, or 1–3 workouts a week" },
  { value: "1.55", label: "3–5 workouts a week" },
  { value: "1.725", label: "Hard work or training every day" },
] as const

export const aims = [
  { value: "0.85", label: "Lose slowly" },
  { value: "1", label: "Stay" },
  { value: "1.1", label: "Gain slowly" },
] as const

export interface Body {
  gender: "male" | "female"
  age: number
  weightKg: number
  heightCm: number
}

const roundTo = (step: number, n: number) => Math.round(n / step) * step

/**
 * A starting point, not advice: the Mifflin–St Jeor formula for a day at rest, times how active the day is.
 * Protein is 1.6 g for a kilogram of weight, fat 30% of the calories, carbs the rest.
 * It never goes under 1,200 kcal for women and 1,500 for men.
 */
export function suggestGoals(body: Body, activity: number, aim: number): Goals {
  const rest = 10 * body.weightKg + 6.25 * body.heightCm - 5 * body.age + (body.gender === "male" ? 5 : -161)
  const kcal = roundTo(10, Math.max(rest * activity * aim, body.gender === "male" ? 1500 : 1200))

  const protein = roundTo(5, Math.min(1.6 * body.weightKg, (0.35 * kcal) / 4))
  const fats = roundTo(5, (0.3 * kcal) / 9)
  const carbs = roundTo(5, (kcal - 4 * protein - 9 * fats) / 4)

  return { ...body, kcalTarget: kcal, proteinTarget: protein, carbsTarget: carbs, fatsTarget: fats }
}
