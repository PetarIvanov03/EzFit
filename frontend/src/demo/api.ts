import type { Api, Day, Entry } from "@/api/types"
import { demoGoals, makeEntries } from "@/demo/data"
import { readMessage } from "@/demo/read"
import { clock, toIso } from "@/lib/date"

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** The whole backend in the memory of the page: nothing is sent, and a reload starts it over. */
export function createDemoApi(now = new Date()): Api {
  let nextId = 1
  let entries: Entry[] = makeEntries(toIso(now), clock(now)).map((entry) => ({ ...entry, id: nextId++ }))
  let goals = demoGoals
  const known = new Map<string, Entry>()

  const dayOf = (date: string): Day => ({ date, entries: entries.filter((entry) => entry.date === date) })

  return {
    async getDays(count, before) {
      const dates = [...new Set(entries.map((entry) => entry.date))].filter((date) => !before || date < before)
      return dates.toSorted().reverse().slice(0, count).map(dayOf)
    },
    getDay: async (date) => dayOf(date),

    async addEntries(added) {
      return added.map(({ clientId, replacesSleep, ...data }) => {
        const saved = known.get(clientId)
        if (saved) return saved

        if (replacesSleep) entries = entries.filter((entry) => entry.type !== "sleep" || entry.date !== data.date)
        const entry = { ...data, id: nextId++ }
        entries = [...entries, entry]
        known.set(clientId, entry)
        return entry
      })
    },
    async updateEntry(id, data) {
      if (!entries.some((entry) => entry.id === id)) throw new Error("This is not there any more.")
      const changed = { ...data, id }
      entries = entries.map((entry) => (entry.id === id ? changed : entry))
      return changed
    },
    async deleteEntry(id) {
      entries = entries.filter((entry) => entry.id !== id)
    },

    getGoals: async () => goals,
    async saveGoals(next) {
      goals = next
      return goals
    },

    async read(message, photos) {
      await wait(700)
      return readMessage(message, toIso(new Date()), photos.length)
    },
  }
}
