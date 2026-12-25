import { useSyncExternalStore } from "react"

// This device's sign-in: a token that the server knows and can take back. The browser keeps it.
const KEY = "ezfit.session"

interface State {
  token: string | null
  /** Why there is no sign-in any more, for the sign-in page. */
  message: string | null
}

let state: State = { token: localStorage.getItem(KEY), message: null }
const listeners = new Set<() => void>()

function change(next: State) {
  state = next
  for (const listener of listeners) listener()
}

export const session = {
  getToken: () => state.token,

  start(token: string) {
    localStorage.setItem(KEY, token)
    change({ token, message: null })
  },

  end(message: string | null = null) {
    localStorage.removeItem(KEY)
    change({ token: null, message })
  },

  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
}

// Signed in or out in another tab.
window.addEventListener("storage", ({ key }) => {
  const token = localStorage.getItem(KEY)
  if ((key === KEY || key === null) && token !== state.token) change({ token, message: null })
})

export const useSession = () => useSyncExternalStore(session.subscribe, () => state)
