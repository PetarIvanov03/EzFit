import { expect, test } from "vitest"
import { decimal, duration, plural, whole } from "@/lib/format"

test("numbers are written the way they are read", () => {
  expect(whole(1240.4)).toBe("1,240")
  expect(decimal(12)).toBe("12")
  expect(decimal(12.54)).toBe("12.5")
  expect(duration(45)).toBe("45 min")
  expect(duration(420)).toBe("7 h")
  expect(duration(430)).toBe("7 h 10 min")
  expect(plural(1, "entry", "entries")).toBe("1 entry")
  expect(plural(2, "workout")).toBe("2 workouts")
})
