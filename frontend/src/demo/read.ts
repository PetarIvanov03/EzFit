import type { Draft, EntryData, ReadResult } from "@/api/types"

// The demo has no AI. It knows the words below, enough to show how a sentence turns into entries.

export const examples = ["Sandwich and a coffee", "Ran 5 km in 28 min. Slept 7 h 20 min.", "Pizza and two beers"]

type Food = [words: RegExp, kcal: number, protein: number, carbs: number, fats: number]

// One usual portion of each.
const foods: Food[] = [
  [/\beggs?\b|яйц/, 78, 6.5, 0.5, 5.5],
  [/toast|bread|филия|филии|хляб/, 90, 3, 17, 1],
  [/butter|масло/, 75, 0, 0, 8],
  [/oats|oatmeal|porridge|овес/, 300, 11, 50, 6],
  [/banana|банан/, 105, 1, 27, 0],
  [/apple|ябълк/, 95, 0, 25, 0],
  [/yog|кисело мляко/, 130, 9, 10, 6],
  [/milk|прясно мляко/, 120, 8, 12, 5],
  [/coffee|кафе/, 5, 0, 1, 0],
  [/chicken|пиле/, 250, 46, 0, 7],
  [/beef|steak|pork|meat|говежд|свинск|месо/, 300, 38, 0, 16],
  [/fish|salmon|tuna|риба|сьомг/, 280, 36, 0, 15],
  [/rice|ориз/, 260, 5, 57, 1],
  [/potato|fries|картоф/, 280, 5, 40, 11],
  [/pasta|spaghetti|паста|спагети/, 420, 14, 78, 5],
  [/soup|супа/, 220, 12, 26, 7],
  [/lentil|beans|леща|боб/, 290, 18, 44, 4],
  [/salad|салат/, 180, 6, 10, 13],
  [/cheese|сирене|кашкавал/, 120, 8, 1, 10],
  [/pizza|пица/, 810, 34, 98, 31],
  [/burger|бургер/, 560, 29, 42, 30],
  [/sandwich|сандвич/, 360, 18, 38, 15],
  [/chocolate|шоколад/, 210, 3, 23, 12],
  [/almond|nuts|ядки/, 180, 6, 6, 16],
  [/protein bar|протеин/, 220, 20, 21, 7],
  [/beer|бира/, 215, 2, 17, 0],
  [/wine|вино/, 125, 0, 4, 0],
]

const counts: [RegExp, number][] = [
  [/\b(two|2)\b|(^|\s)(два|две)\s/, 2],
  [/\b(three|3)\b|(^|\s)три\s/, 3],
  [/\b(four|4)\b|(^|\s)четири\s/, 4],
]

const sports: [words: RegExp, title: string, kcalPerMin: number][] = [
  [/\bran\b|\brun|тича|бяга/, "Running", 11],
  [/walk|разход|ходих|вървях/, "Walk", 4],
  [/cycl|bike|колело/, "Cycling", 7],
  [/swam|swim|плува/, "Swimming", 8],
  [/gym|weights|workout|train|фитнес|трениров/, "Gym", 6],
]

export function readMessage(message: string, today: string, photos = 0): ReadResult {
  const drafts: Draft[] = []
  const rejectionReasons: string[] = []

  // "7.5 h" is not the end of a sentence.
  for (const sentence of message.split(/[;\n]|[.!?](?:\s|$)/).map((s) => s.trim())) {
    if (!sentence) continue
    const entry = readSentence(sentence)
    if (entry) drafts.push({ ...entry, date: today, needsReview: false })
    else rejectionReasons.push(`The demo does not know “${sentence}”. The real app reads it with AI; here add it by hand.`)
  }

  if (photos > 0) rejectionReasons.push("The demo does not read photos. The real app does, with AI.")
  return { drafts, rejectionReasons }
}

function readSentence(sentence: string): EntryData | null {
  const text = sentence.toLowerCase().replace(/(\d),(\d)/g, "$1.$2")
  const minutes = readMinutes(text)

  if (/sle(ep|pt)|\bnap\b|спах|сън/.test(text)) return minutes ? { type: "sleep", totalSleepMin: minutes } : null

  const sport = sports.find(([words]) => words.test(text))
  if (sport) {
    const [, title, kcalPerMin] = sport
    const distanceKm = Number(/(\d+(?:\.\d+)?)\s*(?:km|км)/.exec(text)?.[1]) || null
    return { type: "activity", title, distanceKm, durationMin: minutes, activityKcal: minutes && Math.round(minutes * kcalPerMin) }
  }

  const eaten = foods.flatMap((food) => {
    const found = food[0].exec(text)
    return found ? [{ food, times: countBefore(text.slice(0, found.index)) }] : []
  })
  if (eaten.length === 0) return null

  const sum = (column: 1 | 2 | 3 | 4) => eaten.reduce((total, { food, times }) => total + food[column] * times, 0)
  return {
    type: "meal",
    title: sentence.charAt(0).toUpperCase() + sentence.slice(1),
    foodKcal: Math.round(sum(1)),
    protein: sum(2),
    carbs: sum(3),
    fats: sum(4),
  }
}

/** "7 h 20 min", "28 min", "7.5 hours", "7:20" */
function readMinutes(text: string): number | null {
  const [, clockHours, clockMinutes] = /(\d{1,2}):(\d{2})/.exec(text) ?? []
  if (clockHours) return Number(clockHours) * 60 + Number(clockMinutes)

  const hours = Number(/(\d+(?:\.\d+)?)\s*(?:h|ч)/.exec(text)?.[1] ?? 0)
  const minutes = Number(/(\d+)\s*(?:m(?!\w*k)|мин)/.exec(text)?.[1] ?? 0)
  return Math.round(hours * 60 + minutes) || null
}

/** The number right before the food: "toast and two eggs" is one toast. */
function countBefore(before: string): number {
  const near = before.split(/,|\band\b|\bwith\b|(?:^|\s)(?:и|с|със)\s/).at(-1) ?? ""
  return counts.find(([words]) => words.test(near))?.[1] ?? 1
}
