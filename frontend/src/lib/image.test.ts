import { expect, test } from "vitest"
import { planParts } from "@/lib/image"

test("a photo stays in one piece", () => {
  expect(planParts({ width: 3000, height: 4000 })).toEqual({ width: 1000, height: 1333, tops: [0], partHeight: 1333 })
  expect(planParts({ width: 4000, height: 3000 })).toMatchObject({ width: 1600, height: 1200, tops: [0] })
  expect(planParts({ width: 300, height: 200 })).toMatchObject({ width: 300, height: 200, tops: [0] })
})

test("a long screenshot is cut into parts that overlap and reach the end", () => {
  const { height, tops, partHeight } = planParts({ width: 1170, height: 12766 })
  expect(tops).toEqual([0, 2420, 4840, 7260, 9680])
  expect(tops.at(-1)! + partHeight).toBeGreaterThanOrEqual(height)
  expect(tops.at(-1)!).toBeLessThan(height)
})
