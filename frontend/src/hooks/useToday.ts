import { useEffect, useState } from "react"
import { toIso } from "@/lib/date"

/** Today on the phone's calendar. It moves on by itself when the app stays open past midnight. */
export function useToday(): string {
  const [today, setToday] = useState(() => toIso(new Date()))

  useEffect(() => {
    const check = () => setToday(toIso(new Date()))
    const timer = setInterval(check, 60_000)
    document.addEventListener("visibilitychange", check)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", check)
    }
  }, [])

  return today
}
