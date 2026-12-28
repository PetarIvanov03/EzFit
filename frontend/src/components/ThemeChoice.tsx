import { useSyncExternalStore } from "react"
import { Choice } from "@/components/Choice"
import { getTheme, setTheme, subscribeTheme } from "@/lib/theme"

const options = [
  { value: "auto", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const

export function ThemeChoice() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme)
  return <Choice label="Theme" options={options} value={theme} onChange={setTheme} />
}
