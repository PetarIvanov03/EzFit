import { useMutation } from "@tanstack/react-query"
import { useState, type ReactNode } from "react"
import { useApi } from "@/api/context"
import { useAddEntries } from "@/api/queries"
import type { NewEntry } from "@/api/types"
import { ComposerContext, type DraftItem } from "@/components/composer/composer"
import { DraftSheet } from "@/components/composer/DraftSheet"
import { useToast } from "@/components/toast"
import { useToday } from "@/hooks/useToday"
import { clock } from "@/lib/date"
import { toForm } from "@/lib/entryForm"
import { MAX_PHOTOS, preparePhotos } from "@/lib/image"

const fileKey = (file: File) => `${file.name}:${file.size}:${file.lastModified}`

interface ComposerProviderProps {
  children: ReactNode
  /** Where the browser keeps the text until it is sent. Without it the text goes with the page. */
  textKey?: string
  /** Sentences to try with one tap. */
  examples?: string[]
}

/**
 * Lives above the pages: reading takes a while, and going to another screen in the meantime
 * loses neither the text nor the answer.
 */
export function ComposerProvider({ children, textKey, examples }: ComposerProviderProps) {
  const api = useApi()
  const today = useToday()
  const toast = useToast()
  const add = useAddEntries()
  const [text, writeText] = useState(() => (textKey && localStorage.getItem(textKey)) ?? "")
  const [photos, setPhotos] = useState<File[]>([])
  const [isPreparing, setIsPreparing] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [open, setOpen] = useState<{ drafts: DraftItem[]; isByHand: boolean; notRead: string[] } | null>(null)

  const setText = (next: string) => {
    writeText(next)
    if (textKey) localStorage.setItem(textKey, next)
  }

  const read = useMutation({
    mutationKey: ["read"],
    mutationFn: async () => {
      setIsPreparing(photos.length > 0)
      const ready = await preparePhotos(photos).finally(() => setIsPreparing(false))
      return api.read(text.trim(), ready)
    },
  })

  const send = (day: string) => {
    // Enter on a keyboard can come twice.
    if (read.isPending) return
    if (text.trim() === "" && photos.length === 0) {
      setProblem("Write what it was or add a photo.")
      return
    }
    setProblem(null)
    read.mutate(undefined, {
      onError: (error) => setProblem(error.message),
      onSuccess: ({ drafts, rejectionReasons }) => {
        if (drafts.length === 0) {
          setProblem(rejectionReasons.join(" ") || "Nothing about food, a workout or sleep was found.")
          return
        }
        add.reset()
        setOpen({
          isByHand: false,
          notRead: rejectionReasons,
          drafts: drafts.map(({ needsReview, ...draft }) => {
            const date = draft.date === today ? day : draft.date
            const time = draft.time ?? (date === today && draft.type !== "sleep" ? clock() : null)
            return {
              clientId: crypto.randomUUID(),
              needsReview,
              isOpen: needsReview || drafts.length === 1,
              form: toForm({ ...draft, date, time }),
            }
          }),
        })
      },
    })
  }

  // Lives here and not in the sheet: closing it in the middle of saving must still clear the text,
  // or the same meal would be sent once more.
  const save = (entries: NewEntry[]) =>
    add.mutate(entries, {
      onError: (error) => setProblem(error.message),
      onSuccess: () => {
        toast({ text: entries.length === 1 ? "Saved" : `${entries.length} entries saved` })
        setProblem(null)
        setOpen(null)
        setText("")
        setPhotos([])
      },
    })

  const addByHand = (day: string) => {
    setProblem(null)
    add.reset()
    setOpen({
      isByHand: true,
      notRead: [],
      drafts: [
        {
          clientId: crypto.randomUUID(),
          needsReview: false,
          isOpen: true,
          form: toForm({ type: "meal", date: day, time: day === today ? clock() : null, title: text.trim().slice(0, 200) }),
        },
      ],
    })
  }

  return (
    <ComposerContext
      value={{
        text,
        setText,
        photos,
        addPhotos: (files) => {
          const known = new Set(photos.map(fileKey))
          const next = [...photos, ...files.filter((file) => !known.has(fileKey(file)))]
          setPhotos(next.slice(0, MAX_PHOTOS))
          setProblem(next.length > MAX_PHOTOS ? `Up to ${MAX_PHOTOS} photos at once. The rest were left out.` : null)
        },
        removePhoto: (file) => setPhotos(photos.filter((photo) => photo !== file)),
        step: isPreparing ? "preparing" : read.isPending ? "reading" : "writing",
        problem,
        examples,
        send,
        addByHand,
      }}
    >
      {children}
      {open && (
        <DraftSheet
          {...open}
          onSave={save}
          isSaving={add.isPending}
          error={add.error}
          onClose={() => setOpen(null)}
        />
      )}
    </ComposerContext>
  )
}
