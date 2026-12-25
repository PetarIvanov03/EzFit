import { describe, expect, test } from "vitest"
import type { NewEntry } from "@/api/types"
import { createDemoApi } from "@/demo/api"
import { makeEntries } from "@/demo/data"
import { examples, readMessage } from "@/demo/read"

const today = "2026-12-25"

describe("the made-up person", () => {
  test.each(["00:00", "07:30", "08:10", "14:00", "23:59"])("has something today at %s, and nothing from later", (now) => {
    const ofToday = makeEntries(today, now).filter((entry) => entry.date === today)
    expect(ofToday.some((entry) => entry.type === "meal")).toBe(true)
    expect(ofToday.filter((entry) => entry.time && entry.time > now)).toEqual([])
  })

  test("has no days in the future, also around the new year", () => {
    const dates = makeEntries("2027-01-01", "12:00").map((entry) => entry.date)
    expect(dates.toSorted().at(-1)).toBe("2027-01-01")
    expect(dates.toSorted()[0]).toBe("2026-11-24")
  })

  test("eats meals whose calories match their grams", () => {
    for (const { type, title, foodKcal, protein, carbs, fats } of makeEntries(today, "23:59")) {
      if (type !== "meal") continue
      const fromGrams = 4 * protein! + 4 * carbs! + 9 * fats!
      expect(Math.abs(fromGrams - foodKcal!) / foodKcal!, title!).toBeLessThan(0.05)
    }
  })

  test("sleeps as long as the parts of the night together", () => {
    for (const { type, totalSleepMin, deepMin, remMin, lightMin } of makeEntries(today, "23:59")) {
      if (type === "sleep") expect(deepMin! + remMin! + lightMin!).toBe(totalSleepMin)
    }
  })
})

describe("reading a sentence", () => {
  test("knows every example that the demo offers", () => {
    for (const example of examples) {
      const { drafts, rejectionReasons } = readMessage(example, today)
      expect(rejectionReasons).toEqual([])
      expect(drafts.length).toBeGreaterThan(0)
    }
  })

  test("knows the hint in the empty field", () => {
    const { drafts } = readMessage("Two eggs and toast. Ran 5 km in 28 min. Slept 7 h 20 min.", today)
    expect(drafts).toMatchObject([
      { type: "meal", title: "Two eggs and toast", foodKcal: 246, protein: 16 },
      { type: "activity", title: "Running", distanceKm: 5, durationMin: 28, activityKcal: 308 },
      { type: "sleep", totalSleepMin: 440 },
    ])
  })

  test.each([
    ["Slept 7.5 hours", 450],
    ["slept 7,5 h", 450],
    ["Sleep 6:45", 405],
    ["Спах 7 ч и 20 мин", 440],
    ["Nap 25 min", 25],
  ])("%s", (message, minutes) => {
    expect(readMessage(message, today).drafts).toMatchObject([{ type: "sleep", totalSleepMin: minutes }])
  })

  test("counts only the food next to the number", () => {
    expect(readMessage("Toast and three eggs", today).drafts[0].foodKcal).toBe(90 + 3 * 78)
    expect(readMessage("Две яйца и филия", today).drafts[0].foodKcal).toBe(2 * 78 + 90)
  })

  test("a walk of 5 km without a time has no made-up minutes", () => {
    expect(readMessage("Walked 5 km", today).drafts).toMatchObject([{ type: "activity", distanceKm: 5, durationMin: null, activityKcal: null }])
  })

  test("says what it does not know", () => {
    const { drafts, rejectionReasons } = readMessage("Two eggs. Quinoa bowl", today, 1)
    expect(drafts).toHaveLength(1)
    expect(rejectionReasons).toHaveLength(2)
    expect(rejectionReasons[0]).toContain("“Quinoa bowl”")
  })
})

describe("the backend in memory", () => {
  const entry = (patch: Partial<NewEntry> = {}): NewEntry => ({ clientId: crypto.randomUUID(), date: today, type: "meal", title: "Soup", foodKcal: 200, ...patch })
  const create = () => createDemoApi(new Date(2026, 11, 25, 14, 0))

  test("reads days in pages, the newest first", async () => {
    const api = create()
    const first = await api.getDays(30)
    const second = await api.getDays(30, first.at(-1)!.date)
    expect(first[0].date).toBe(today)
    expect(first).toHaveLength(30)
    expect(second).toHaveLength(6)
    expect(second[0].date < first.at(-1)!.date).toBe(true)
  })

  test("saves the same entry once, changes and deletes it", async () => {
    const api = create()
    const before = (await api.getDay(today)).entries.length
    const sent = entry()
    const [saved] = await api.addEntries([sent])
    await api.addEntries([sent])
    expect((await api.getDay(today)).entries).toHaveLength(before + 1)

    await api.updateEntry(saved.id, { date: today, type: "meal", title: "Bigger soup", foodKcal: 300 })
    expect((await api.getDay(today)).entries.at(-1)).toMatchObject({ title: "Bigger soup", foodKcal: 300 })
    await api.deleteEntry(saved.id)
    expect((await api.getDay(today)).entries).toHaveLength(before)
  })

  test("new sleep takes the place of the old one only when asked", async () => {
    const api = create()
    const sleeps = async () => (await api.getDay(today)).entries.filter((e) => e.type === "sleep").length
    await api.addEntries([entry({ type: "sleep", totalSleepMin: 20 })])
    expect(await sleeps()).toBe(2)
    await api.addEntries([entry({ type: "sleep", totalSleepMin: 450, replacesSleep: true })])
    expect(await sleeps()).toBe(1)
  })
})
