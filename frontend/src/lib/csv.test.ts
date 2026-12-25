import { expect, test } from "vitest"
import type { Day } from "@/api/types"
import { readAllDays, toCsv } from "@/lib/csv"

const day = (date: string, title = "Eggs"): Day => ({ date, entries: [{ id: 1, date, type: "meal", title, foodKcal: 310 }] })

test("one row for each entry, with empty cells for what is missing", () => {
  const [head, row, end] = toCsv([day("2026-12-25")]).split("\r\n")
  expect(head.startsWith("\uFEFFDate,Time,Kind,Title,Eaten kcal")).toBe(true)
  expect(row).toBe("2026-12-25,,meal,Eggs,310" + ",".repeat(15))
  expect(row.split(",")).toHaveLength(head.split(",").length)
  expect(end).toBe("")
})

test("commas, quotes and new lines stay inside their cell", () => {
  expect(toCsv([day("2026-12-25", 'Eggs, "big"\nones')])).toContain('meal,"Eggs, ""big""\nones",310')
})

test("a title cannot turn into a formula", () => {
  expect(toCsv([day("2026-12-25", "=1+1")])).toContain("meal,'=1+1,310")
})

test("reads page after page until the days end", async () => {
  const days = Array.from({ length: 130 }, (_, i) => day(new Date(Date.UTC(2026, 11, 25 - i)).toISOString().slice(0, 10)))
  const getDays = (count: number, before?: string) =>
    Promise.resolve(days.filter((d) => !before || d.date < before).slice(0, count))

  expect(await readAllDays({ getDays })).toEqual(days)
})
