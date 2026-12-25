import { expect, test } from "vitest"
import { addDays, dayName, isIsoDate, longDay, shortDay, weekName, weekStart } from "@/lib/date"

test("days cross months, years and the change to summer time", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
  expect(addDays("2026-03-28", 1)).toBe("2026-03-29")
  expect(addDays("2026-03-29", 1)).toBe("2026-03-30")
  expect(addDays("2028-03-01", -1)).toBe("2028-02-29")
})

test("a week starts on Monday", () => {
  expect(weekStart("2026-12-25")).toBe("2026-12-21")
  expect(weekStart("2026-12-21")).toBe("2026-12-21")
  expect(weekStart("2026-12-27")).toBe("2026-12-21")
})

test("days and weeks have names", () => {
  expect(dayName("2026-12-25", "2026-12-25")).toBe("Today")
  expect(dayName("2026-12-24", "2026-12-25")).toBe("Yesterday")
  expect(dayName("2026-12-22", "2026-12-25")).toBe("Tuesday")
  expect(longDay("2026-12-24", "2026-12-25")).toBe("Thursday 24 December")
  expect(longDay("2025-12-24", "2026-12-25")).toBe("Wednesday 24 December 2025")
  expect(shortDay("2026-12-24")).toBe("Thu 24 Dec")
  expect(weekName("2026-12-21", "2026-12-25")).toBe("This week")
  expect(weekName("2026-12-14", "2026-12-25")).toBe("Last week")
  expect(weekName("2026-12-07", "2026-12-25")).toBe("7 – 13 December")
  expect(weekName("2026-11-30", "2026-12-25")).toBe("30 November – 6 December")
})

test("only real days are days", () => {
  expect(isIsoDate("2026-02-28")).toBe(true)
  expect(isIsoDate("2026-02-30")).toBe(false)
  expect(isIsoDate("2026-2-3")).toBe(false)
  expect(isIsoDate("yesterday")).toBe(false)
})
