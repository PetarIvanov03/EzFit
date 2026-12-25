import { expect, test } from "vitest"
import { readForm, scaleMeal, toForm } from "@/lib/entryForm"

const today = "2026-12-25"
const meal = toForm({ type: "meal", date: today, title: "Eggs", foodKcal: 310, protein: 19.4, carbs: 21, fats: 17 })

test("a meal goes there and back without changing", () => {
  expect(readForm(meal, today).entry).toEqual({
    type: "meal",
    date: today,
    time: null,
    title: "Eggs",
    foodKcal: 310,
    protein: 19.4,
    carbs: 21,
    fats: 17,
  })
})

test("what is missing or wrong is said next to the field", () => {
  const wrong = { ...meal, title: " ", foodKcal: "", protein: "many", date: "2026-12-26" }
  expect(readForm(wrong, today).errors).toEqual({
    title: "What was it?",
    foodKcal: "How many?",
    protein: "Write a number.",
    date: "This day has not come yet.",
  })
  expect(readForm({ ...meal, foodKcal: "12000" }, today).errors).toEqual({ foodKcal: "Between 0 and 10,000." })
})

test("sleep is typed in hours and minutes", () => {
  const sleep = { ...toForm({ type: "sleep", date: today, totalSleepMin: 430 }), sleepScore: "82" }
  expect([sleep.sleepHours, sleep.sleepMinutes]).toEqual(["7", "10"])
  expect(readForm(sleep, today).entry).toMatchObject({ totalSleepMin: 430, sleepScore: 82 })
  expect(readForm({ ...sleep, sleepHours: "", sleepMinutes: "" }, today).errors).toEqual({ sleepHours: "How long?" })
})

test("a workout needs a length or calories", () => {
  const workout = toForm({ type: "activity", date: today, title: "Running" })
  expect(readForm(workout, today).errors).toEqual({ durationMin: "How long?" })
  expect(readForm({ ...workout, activityKcal: "300" }, today).errors).toBeUndefined()
})

test("a portion scales everything", () => {
  expect(scaleMeal(meal, 1.5)).toEqual({ foodKcal: "465", protein: "29.1", carbs: "31.5", fats: "25.5" })
})
