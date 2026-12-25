import { useIsFetching, useIsMutating } from "@tanstack/react-query"
import { Notice } from "@/components/Notice"
import { useSlow } from "@/hooks/useSlow"

/** The free server sleeps when nobody uses it; after a few seconds of waiting this says so. */
export function AsleepNotice() {
  // Reading with AI is slow by itself and says so on its button.
  const sending = useIsMutating({ predicate: (mutation) => mutation.options.mutationKey?.[0] !== "read" })
  const isSlow = useSlow(useIsFetching() + sending > 0, 5000)

  return (
    isSlow && (
      <div role="status">
        <Notice>The server was asleep and is waking up. It can take up to a minute.</Notice>
      </div>
    )
  )
}
