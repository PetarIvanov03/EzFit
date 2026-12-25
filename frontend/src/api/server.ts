import { ApiError, request } from "@/api/client"
import type { Api } from "@/api/types"
import { clock, toIso } from "@/lib/date"

export const serverApi: Api = {
  getDays: (count, before) => request("GET", `/day/list?count=${count}${before ? `&before=${before}` : ""}`),
  getDay: (date) => request("GET", `/day?date=${date}`),
  addEntries: (entries) => request("POST", "/entry", entries),
  updateEntry: (id, entry) => request("PUT", `/entry/${id}`, entry),
  deleteEntry: (id) =>
    request<void>("DELETE", `/entry/${id}`).catch((error) => {
      // Already deleted on another device is just as good.
      if (!(error instanceof ApiError && error.status === 404)) throw error
    }),

  getGoals: () => request("GET", "/profile"),
  saveGoals: (goals) => request("PUT", "/profile", goals),

  read(message, photos) {
    const now = new Date()
    const form = new FormData()
    if (message) form.append("message", message)
    for (const photo of photos) form.append("images", photo)
    form.append("now", `${toIso(now)}T${clock(now)}`)
    return request("POST", "/log", form)
  },
}
