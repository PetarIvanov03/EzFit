export type Theme = "auto" | "light" | "dark"

const KEY = "ezfit.theme"
const system = window.matchMedia("(prefers-color-scheme: dark)")
const listeners = new Set<() => void>()

/** Nothing saved means "follow the device". */
export function savedTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === "light" || saved === "dark" ? saved : "auto"
  } catch {
    return "auto"
  }
}

// The demo keeps nothing on the device, so there the choice lasts until the page is closed.
const isDemo = /^\/demo(\/|$)/.test(location.pathname)

// The choice also lives here, for browsers that refuse to keep it.
let current = savedTheme()

export const getTheme = () => current

export function subscribeTheme(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

function apply() {
  const root = document.documentElement
  root.dataset.switching = ""
  if (current === "auto") delete root.dataset.theme
  else root.dataset.theme = current
  const isDark = current === "dark" || (current === "auto" && system.matches)
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", isDark ? "#0c1619" : "#eef4f5")
  requestAnimationFrame(() => delete root.dataset.switching)
  for (const listener of listeners) listener()
}

export function setTheme(theme: Theme) {
  current = theme
  try {
    if (isDemo) return
    if (theme === "auto") localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, theme)
  } catch {
    // It still works until the page is closed.
  } finally {
    apply()
  }
}

system.addEventListener("change", apply)
// Another tab changed it. A null key means that everything was cleared.
window.addEventListener("storage", ({ key }) => {
  if (key !== KEY && key !== null) return
  current = savedTheme()
  apply()
})
