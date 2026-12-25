import type { Api, Day, Entry } from "@/api/types"

const columns: [name: string, read: (entry: Entry) => string | number | null | undefined][] = [
  ["Date", (e) => e.date],
  ["Time", (e) => e.time],
  ["Kind", (e) => e.type],
  ["Title", (e) => e.title],
  ["Eaten kcal", (e) => e.foodKcal],
  ["Protein g", (e) => e.protein],
  ["Carbs g", (e) => e.carbs],
  ["Fat g", (e) => e.fats],
  ["Burned kcal", (e) => e.activityKcal],
  ["Duration min", (e) => e.durationMin],
  ["Distance km", (e) => e.distanceKm],
  ["Average heart rate", (e) => e.avgHr],
  ["Highest heart rate", (e) => e.maxHr],
  ["Climb m", (e) => e.elevationM],
  ["Steps", (e) => e.steps],
  ["Sleep min", (e) => e.totalSleepMin],
  ["Deep sleep min", (e) => e.deepMin],
  ["REM sleep min", (e) => e.remMin],
  ["Light sleep min", (e) => e.lightMin],
  ["Sleep score", (e) => e.sleepScore],
]

/** One row for each entry, for Excel and the like. */
export function toCsv(days: Day[]): string {
  const rows = days.flatMap((day) => day.entries).map((entry) => columns.map(([, read]) => cell(read(entry))))

  // The mark at the start tells Excel that this is UTF-8, otherwise Cyrillic turns into odd signs.
  return "\uFEFF" + [columns.map(([name]) => name), ...rows].map((row) => row.join(",") + "\r\n").join("")
}

function cell(value: string | number | null | undefined): string {
  if (typeof value !== "string") return String(value ?? "")

  // Excel would run a title that begins like a formula.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

const PAGE = 60

/** Every day there is, however far back. */
export async function readAllDays(api: Pick<Api, "getDays">): Promise<Day[]> {
  const all: Day[] = []
  for (;;) {
    const page = await api.getDays(PAGE, all.at(-1)?.date)
    all.push(...page)
    if (page.length < PAGE) return all
  }
}
