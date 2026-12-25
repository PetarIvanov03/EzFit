import type { DatedEntry, EntryData, EntryType } from "@/api/types"
import { isIsoDate } from "@/lib/date"
import { decimal } from "@/lib/format"
import { parseNumber } from "@/lib/number"

/** Everything as it is typed. It becomes numbers only when it is saved. */
export interface EntryForm {
  type: EntryType
  date: string
  time: string
  title: string

  foodKcal: string
  protein: string
  carbs: string
  fats: string

  durationMin: string
  activityKcal: string
  distanceKm: string
  avgHr: string
  maxHr: string
  elevationM: string
  steps: string

  sleepHours: string
  sleepMinutes: string
  sleepScore: string
  deepMin: string
  remMin: string
  lightMin: string
}

export type FormErrors = Partial<Record<keyof EntryForm, string>>

const text = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(Math.round(n * 100) / 100))

export function toForm(entry: EntryData & { date: string }): EntryForm {
  const sleep = entry.totalSleepMin
  return {
    type: entry.type,
    date: entry.date,
    time: entry.time ?? "",
    title: entry.title ?? "",
    foodKcal: text(entry.foodKcal),
    protein: text(entry.protein),
    carbs: text(entry.carbs),
    fats: text(entry.fats),
    durationMin: text(entry.durationMin),
    activityKcal: text(entry.activityKcal),
    distanceKm: text(entry.distanceKm),
    avgHr: text(entry.avgHr),
    maxHr: text(entry.maxHr),
    elevationM: text(entry.elevationM),
    steps: text(entry.steps),
    sleepHours: sleep ? String(Math.floor(sleep / 60)) : "",
    sleepMinutes: sleep ? String(sleep % 60) : "",
    sleepScore: text(entry.sleepScore),
    deepMin: text(entry.deepMin),
    remMin: text(entry.remMin),
    lightMin: text(entry.lightMin),
  }
}

/** The same meal, half or twice as much. */
export function scaleMeal(form: EntryForm, times: number): Pick<EntryForm, "foodKcal" | "protein" | "carbs" | "fats"> {
  const scale = (value: string, whole = false) => {
    const n = parseNumber(value, { whole })
    if (n === null || n === undefined) return value
    return whole ? String(Math.round(n * times)) : decimal(n * times).replaceAll(",", "")
  }
  return {
    foodKcal: scale(form.foodKcal, true),
    protein: scale(form.protein),
    carbs: scale(form.carbs),
    fats: scale(form.fats),
  }
}

/** The numbers as they are now, for the one line that sums an entry up. Nothing is checked. */
export function previewForm(form: EntryForm): EntryData {
  const number = (value: string, whole = true) => parseNumber(value, { whole }) ?? null
  return {
    type: form.type,
    title: form.title.trim() || null,
    foodKcal: number(form.foodKcal),
    protein: number(form.protein, false),
    carbs: number(form.carbs, false),
    fats: number(form.fats, false),
    durationMin: number(form.durationMin),
    activityKcal: number(form.activityKcal),
    distanceKm: number(form.distanceKm, false),
    avgHr: number(form.avgHr),
    steps: number(form.steps),
    totalSleepMin: (number(form.sleepHours) ?? 0) * 60 + (number(form.sleepMinutes) ?? 0),
    sleepScore: number(form.sleepScore),
    deepMin: number(form.deepMin),
    remMin: number(form.remMin),
    lightMin: number(form.lightMin),
  }
}

type Read = { entry: DatedEntry; errors?: undefined } | { entry?: undefined; errors: FormErrors }

/** The same limits as the backend (DTOs/EntryData.cs), so that a mistake shows before it is sent. */
export function readForm(form: EntryForm, today: string): Read {
  const errors: FormErrors = {}

  const number = (field: keyof EntryForm, max: number, { whole = true, min = 0 } = {}) => {
    const value = parseNumber(form[field], { whole })
    if (value === null) return null
    if (value === undefined) errors[field] = "Write a number."
    else if (value < min || value > max) errors[field] = `Between ${min} and ${max.toLocaleString("en-GB")}.`
    return value ?? null
  }

  if (!isIsoDate(form.date)) errors.date = "Choose a day."
  else if (form.date > today) errors.date = "This day has not come yet."

  const title = form.title.trim()
  if (title.length > 200) errors.title = "Up to 200 characters."

  const entry: DatedEntry = { type: form.type, date: form.date, time: form.time || null, title: title || null }

  switch (form.type) {
    case "meal":
      entry.foodKcal = number("foodKcal", 10000)
      entry.protein = number("protein", 1000, { whole: false })
      entry.carbs = number("carbs", 1000, { whole: false })
      entry.fats = number("fats", 1000, { whole: false })
      if (!title) errors.title = "What was it?"
      if (entry.foodKcal === null) errors.foodKcal ??= "How many?"
      break

    case "activity":
      entry.durationMin = number("durationMin", 1440)
      entry.activityKcal = number("activityKcal", 10000)
      entry.distanceKm = number("distanceKm", 1000, { whole: false })
      entry.avgHr = number("avgHr", 260, { min: 20 })
      entry.maxHr = number("maxHr", 260, { min: 20 })
      entry.elevationM = number("elevationM", 10000)
      entry.steps = number("steps", 200000)
      if (!title) errors.title = "What was it?"
      if (entry.durationMin === null && entry.activityKcal === null) errors.durationMin ??= "How long?"
      break

    case "sleep": {
      const hours = number("sleepHours", 24)
      const minutes = number("sleepMinutes", 59)
      entry.totalSleepMin = (hours ?? 0) * 60 + (minutes ?? 0)
      entry.sleepScore = number("sleepScore", 100)
      entry.deepMin = number("deepMin", 1440)
      entry.remMin = number("remMin", 1440)
      entry.lightMin = number("lightMin", 1440)
      if (entry.totalSleepMin === 0) errors.sleepHours ??= "How long?"
      if (entry.totalSleepMin > 1440) errors.sleepHours ??= "Up to 24 hours."
      break
    }

    case "note":
      if (!title) errors.title = "Write the note."
  }

  return Object.keys(errors).length > 0 ? { errors } : { entry }
}
