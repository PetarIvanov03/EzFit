import { createContext, useContext } from "react"
import type { EntryForm } from "@/lib/entryForm"

/** Where the browser keeps a sentence that is not sent yet. */
export const TEXT_KEY = "ezfit.text"

export interface DraftItem {
  clientId: string
  form: EntryForm
  needsReview: boolean
  /** Several drafts at once start as one line each; the unsure ones start open. */
  isOpen: boolean
  /** Only for sleep, when the day already has some. Undefined until the person chooses. */
  sleepChoice?: "replace" | "add"
}

export interface Composer {
  text: string
  setText: (text: string) => void
  photos: File[]
  addPhotos: (files: File[]) => void
  removePhoto: (file: File) => void
  /** What is happening with the last thing that was sent. */
  step: "writing" | "preparing" | "reading"
  problem: string | null
  /** The day on the screen: what is written there belongs to it, unless the text names another day. */
  send: (day: string) => void
  addByHand: (day: string) => void
}

export const ComposerContext = createContext<Composer | null>(null)

export function useComposer(): Composer {
  const composer = useContext(ComposerContext)
  if (!composer) throw new Error("ComposerProvider is missing")
  return composer
}
