import { expect, test } from "vitest"
import { parseNumber } from "@/lib/number"

test.each([
  ["12.5", 12.5],
  ["12,5", 12.5],
  [" 7 ", 7],
  [",5", 0.5],
  ["12,", 12],
  ["1 200", 1200],
  ["", null],
  ["  ", null],
  ["abc", undefined],
  ["-3", undefined],
  ["1.2.3", undefined],
])("%j is %j", (text, value) => expect(parseNumber(text)).toBe(value))

test.each([
  ["1,200", 1200],
  ["1.200", 1200],
  ["12,345", 12345],
  ["350.4", 350],
  ["350,6", 351],
  ["2 300", 2300],
])("a whole number: %j is %j", (text, value) => expect(parseNumber(text, { whole: true })).toBe(value))
