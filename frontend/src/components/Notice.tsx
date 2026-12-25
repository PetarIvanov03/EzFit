import type { ReactNode } from "react"

const tones = {
  care: "bg-care-soft text-care",
  bad: "bg-bad-soft text-bad",
  calm: "bg-well text-ink-2",
} as const

export function Notice({ tone = "calm", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <div role={tone === "bad" ? "alert" : undefined} className={`rounded-2xl px-4 py-3 text-sm font-medium ${tones[tone]}`}>
      {children}
    </div>
  )
}
