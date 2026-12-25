// A day is text, "2026-12-25", because that is what the person means. A Date is made only to count or to
// show, at noon, so that neither UTC nor summer time can move it to the next day.

const pad = (n: number) => String(n).padStart(2, "0")

export const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function toDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number)
  return new Date(year, month - 1, day, 12)
}

export const isIsoDate = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && toIso(toDate(text)) === text

export function addDays(iso: string, days: number): string {
  const date = toDate(iso)
  date.setDate(date.getDate() + days)
  return toIso(date)
}

/** Monday of that week. */
export const weekStart = (iso: string) => addDays(iso, -((toDate(iso).getDay() + 6) % 7))

export const clock = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

const write = (iso: string, options: Intl.DateTimeFormatOptions) => toDate(iso).toLocaleDateString("en-GB", options)

/** "Friday 25 December", with the year when it is another one. */
export const longDay = (iso: string, today: string) =>
  write(iso, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: iso.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  }).replace(",", "")

/** "Fri 25 Dec" */
export const shortDay = (iso: string) => write(iso, { weekday: "short", day: "numeric", month: "short" }).replace(",", "")

/** "Today", "Yesterday" or the weekday. */
export function dayName(iso: string, today: string): string {
  if (iso === today) return "Today"
  if (iso === addDays(today, -1)) return "Yesterday"
  return write(iso, { weekday: "long" })
}

/** "This week", "Last week" or "8 – 14 December". */
export function weekName(monday: string, today: string): string {
  const thisWeek = weekStart(today)
  if (monday === thisWeek) return "This week"
  if (monday === addDays(thisWeek, -7)) return "Last week"

  const sunday = addDays(monday, 6)
  const sameMonth = monday.slice(0, 7) === sunday.slice(0, 7)
  const from = write(monday, sameMonth ? { day: "numeric" } : { day: "numeric", month: "long" })
  return `${from} – ${write(sunday, { day: "numeric", month: "long" })}`
}
