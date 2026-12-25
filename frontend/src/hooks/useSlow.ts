import { useEffect, useState } from "react"

/** True when something has been going on for longer than it normally takes. */
export function useSlow(isBusy: boolean, afterMs: number): boolean {
  const [isSlow, setIsSlow] = useState(false)

  useEffect(() => {
    if (!isBusy) return
    const timer = setTimeout(() => setIsSlow(true), afterMs)
    return () => {
      clearTimeout(timer)
      setIsSlow(false)
    }
  }, [isBusy, afterMs])

  return isSlow
}
