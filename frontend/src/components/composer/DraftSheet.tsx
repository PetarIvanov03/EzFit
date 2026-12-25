import { ChevronDown, Trash2 } from "lucide-react"
import { useState } from "react"
import { useDays } from "@/api/queries"
import type { EntryType, NewEntry } from "@/api/types"
import { Button } from "@/components/Button"
import { Choice } from "@/components/Choice"
import type { DraftItem } from "@/components/composer/composer"
import { EntryFields } from "@/components/entry/EntryFields"
import { describe, kinds } from "@/components/entry/kinds"
import { Notice } from "@/components/Notice"
import { Sheet } from "@/components/Sheet"
import { useToday } from "@/hooks/useToday"
import { isIsoDate, shortDay } from "@/lib/date"
import { sumDay } from "@/lib/day"
import { previewForm, readForm, type FormErrors } from "@/lib/entryForm"
import { duration, plural } from "@/lib/format"

interface DraftSheetProps {
  drafts: DraftItem[]
  isByHand: boolean
  /** What the AI did not understand next to what it did. */
  notRead: string[]
  onSave: (entries: NewEntry[]) => void
  isSaving: boolean
  error: Error | null
  onClose: () => void
}

/** Nothing is saved before the person has seen the numbers here. */
export function DraftSheet({ drafts, isByHand, notRead, onSave, isSaving, error, onClose }: DraftSheetProps) {
  const today = useToday()
  const [items, setItems] = useState(drafts)
  const [errors, setErrors] = useState<Record<string, FormErrors>>({})
  const { days } = useDays()

  const change = (item: DraftItem, patch: Partial<DraftItem>) =>
    setItems((all) => all.map((other) => (other.clientId === item.clientId ? { ...other, ...patch } : other)))

  const savedSleep = (item: DraftItem) => {
    const day = item.form.type === "sleep" && days?.find(({ date }) => date === item.form.date)
    return day ? sumDay(day).sleepMin : null
  }

  // A watch shows the whole day after a nap, a person writes only the nap. The likelier one is offered.
  const sleepChoice = (item: DraftItem) => {
    const minutes = Number(item.form.sleepHours || 0) * 60 + Number(item.form.sleepMinutes || 0)
    return item.sleepChoice ?? (minutes >= (savedSleep(item) ?? 0) ? "replace" : "add")
  }

  const sleepNote = (item: DraftItem) => {
    const saved = savedSleep(item)
    return saved !== null && `${sleepChoice(item) === "replace" ? "Replaces" : "Added to"} ${duration(saved)}`
  }

  const save = () => {
    const found: Record<string, FormErrors> = {}
    const entries: NewEntry[] = []

    for (const item of items) {
      const read = readForm(item.form, today)
      if (read.errors) found[item.clientId] = read.errors
      else
        entries.push({
          ...read.entry,
          clientId: item.clientId,
          replacesSleep: savedSleep(item) !== null && sleepChoice(item) === "replace" ? true : undefined,
        })
    }

    setErrors(found)
    if (Object.keys(found).length > 0) {
      setItems(items.map((item) => (found[item.clientId] ? { ...item, isOpen: true } : item)))
      return
    }

    onSave(entries)
  }

  return (
    <Sheet
      title={isByHand ? "Add by hand" : "Check and save"}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-3">
          {error && <Notice tone="bad">{error.message}</Notice>}
          <Button look="main" onClick={save} isBusy={isSaving}>
            {items.length === 1 ? "Save" : `Save ${plural(items.length, "entry", "entries")}`}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col">
        {notRead.length > 0 && <Notice>Left out: {notRead.join(" ")}</Notice>}

        {items.map((item) => {
          const fields = (
            <>
              {item.needsReview && <Notice tone="care">The AI is not sure about this one. Check the numbers.</Notice>}
              <EntryFields
                form={item.form}
                errors={errors[item.clientId] ?? {}}
                onChange={(patch) => change(item, { form: { ...item.form, ...patch } })}
                today={today}
                hasPortion={!isByHand}
              />
              {savedSleep(item) !== null && (
                <Choice
                  label={`This day already has ${duration(savedSleep(item) ?? 0)} of sleep`}
                  options={[
                    { value: "replace", label: "Replace it" },
                    { value: "add", label: "Add to it" },
                  ]}
                  value={sleepChoice(item)}
                  onChange={(choice) => change(item, { sleepChoice: choice })}
                />
              )}
            </>
          )

          if (isByHand) {
            return (
              <div key={item.clientId} className="flex flex-col gap-4">
                <Choice
                  label="Kind of entry"
                  isLabelHidden
                  options={Object.entries(kinds).map(([value, { name }]) => ({ value: value as EntryType, label: name }))}
                  value={item.form.type}
                  onChange={(type) => change(item, { form: { ...item.form, type } })}
                />
                {fields}
              </div>
            )
          }

          return (
            <details
              key={item.clientId}
              open={item.isOpen}
              onToggle={(e) => change(item, { isOpen: e.currentTarget.open })}
              className="group border-b border-line last:border-0"
            >
              <summary className="flex min-h-16 list-none items-center gap-2 py-2.5 [&::-webkit-details-marker]:hidden">
                <DraftLine item={item} today={today} note={sleepNote(item)} />
                <ChevronDown className="size-5 shrink-0 text-ink-3 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="flex flex-col gap-4 pt-1 pb-5">
                {fields}
                {items.length > 1 && (
                  <Button look="danger" className="-ml-5 self-start" onClick={() => setItems(items.filter((other) => other !== item))}>
                    <Trash2 className="size-5" aria-hidden />
                    Leave this one out
                  </Button>
                )}
              </div>
            </details>
          )
        })}
      </div>
    </Sheet>
  )
}

/** One line is enough to see that the AI got it right. */
function DraftLine({ item, today, note }: { item: DraftItem; today: string; note: string | false }) {
  const { icon: Icon, name } = kinds[item.form.type]
  const { title, details, figure, unit } = describe(previewForm(item.form))
  const when = [item.form.date !== today && isIsoDate(item.form.date) && shortDay(item.form.date), item.form.time]
  const line = [...when, details, note].filter(Boolean).join(" · ")

  return (
    <>
      <Icon className="mr-1 size-5 shrink-0 text-ink-3" aria-label={name} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold break-words">{title}</span>
        {item.needsReview && !item.isOpen && <span className="block text-sm font-medium text-care">Check the numbers</span>}
        {line && <span className="block text-sm text-ink-3">{line}</span>}
      </span>
      {figure && (
        <span className="shrink-0 text-right">
          <span className="number block text-xl tabular-nums">{figure}</span>
          <span className="block text-xs text-ink-3">{unit}</span>
        </span>
      )}
    </>
  )
}
