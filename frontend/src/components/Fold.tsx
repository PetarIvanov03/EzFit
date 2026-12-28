import { ChevronDown } from "lucide-react"
import { useState, type ReactNode } from "react"

/** A part that is needed rarely: closed, with an arrow that says it opens. */
export function Fold({ title, startsOpen = false, children }: { title: string; startsOpen?: boolean; children: ReactNode }) {
  // Only at the start; afterwards the browser remembers what the person did.
  const [isOpen] = useState(startsOpen)

  return (
    <details open={isOpen} className="group rounded-3xl border border-line bg-card px-4 open:pb-4 md:px-5">
      <summary className="flex min-h-14 list-none items-center justify-between gap-3 font-semibold text-accent [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="size-5 shrink-0 text-ink-3 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      {children}
    </details>
  )
}
