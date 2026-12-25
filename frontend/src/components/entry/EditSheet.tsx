import { Trash2 } from "lucide-react"
import { useState } from "react"
import { useAddEntries, useDeleteEntry, useUpdateEntry } from "@/api/queries"
import type { Entry } from "@/api/types"
import { Button } from "@/components/Button"
import { EntryFields } from "@/components/entry/EntryFields"
import { describe, kinds } from "@/components/entry/kinds"
import { Notice } from "@/components/Notice"
import { Sheet } from "@/components/Sheet"
import { useToast } from "@/components/toast"
import { useToday } from "@/hooks/useToday"
import { readForm, toForm, type FormErrors } from "@/lib/entryForm"

export function EditSheet({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const today = useToday()
  const toast = useToast()
  const [form, setForm] = useState(() => toForm(entry))
  const [errors, setErrors] = useState<FormErrors>({})
  const update = useUpdateEntry()
  const remove = useDeleteEntry()
  const restore = useAddEntries()

  const save = () => {
    const read = readForm(form, today)
    setErrors(read.errors ?? {})
    if (read.errors) return

    update.mutate(
      { id: entry.id, entry: read.entry },
      {
        onSuccess: () => {
          toast({ text: "Saved" })
          onClose()
        },
      },
    )
  }

  const deleteIt = () =>
    remove.mutate(entry.id, {
      onSuccess: () => {
        const { id: _, ...data } = entry
        toast({
          text: `${describe(entry).title} deleted`,
          action: { label: "Undo", run: () => restore.mutate([{ ...data, clientId: crypto.randomUUID() }]) },
        })
        onClose()
      },
    })

  const isBusy = update.isPending || remove.isPending
  const error = update.error ?? remove.error

  return (
    <Sheet
      title={kinds[entry.type].name}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-3">
          {error && <Notice tone="bad">{error.message}</Notice>}
          <div className="flex gap-3">
            <Button look="danger" onClick={deleteIt} isBusy={remove.isPending} disabled={isBusy}>
              <Trash2 className="size-5" aria-hidden />
              Delete
            </Button>
            <Button look="main" className="flex-1" onClick={save} isBusy={update.isPending} disabled={isBusy}>
              Save
            </Button>
          </div>
        </div>
      }
    >
      <EntryFields form={form} errors={errors} onChange={(patch) => setForm({ ...form, ...patch })} today={today} />
    </Sheet>
  )
}
