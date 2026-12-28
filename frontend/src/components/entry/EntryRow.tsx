import type { Entry } from "@/api/types"
import { describe, kinds } from "@/components/entry/kinds"

/** The whole row opens the entry for changing. */
export function EntryRow({ entry, onOpen }: { entry: Entry; onOpen: () => void }) {
  const { title, details, figure, unit } = describe(entry)
  const { icon: Icon, name } = kinds[entry.type]

  return (
    <li>
      <button type="button" onClick={onOpen} className="flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-well active:bg-well">
        <span className="flex w-10 shrink-0 flex-col items-center gap-0.5 text-ink-3">
          <Icon className="size-5" aria-label={name} />
          {entry.time && <span className="text-xs tabular-nums">{entry.time}</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words">{title}</span>
          {details && <span className="block text-sm text-ink-3">{details}</span>}
        </span>
        {figure && (
          <span className="shrink-0 text-right">
            <span className="number block text-xl tabular-nums">{figure}</span>
            <span className="block text-xs text-ink-3">{unit}</span>
          </span>
        )}
      </button>
    </li>
  )
}
