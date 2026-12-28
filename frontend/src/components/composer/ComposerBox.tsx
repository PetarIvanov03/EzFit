import { Camera, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button, IconButton } from "@/components/Button"
import { useComposer } from "@/components/composer/composer"
import { Notice } from "@/components/Notice"

// A phone keyboard has no Shift+Enter, so there Enter is a new line and only the button sends.
const hasKeyboard = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches

/** `isReady` puts the cursor in the field at once, only where there is a real keyboard. */
export function ComposerBox({ day, isReady = false }: { day: string; isReady?: boolean }) {
  const { text, setText, photos, addPhotos, removePhoto, step, problem, examples, send, addByHand } = useComposer()
  const fileInput = useRef<HTMLInputElement>(null)
  const textField = useRef<HTMLTextAreaElement>(null)
  const isBusy = step !== "writing"

  useEffect(() => {
    if (isReady && hasKeyboard()) textField.current?.focus({ preventScroll: true })
  }, [isReady])

  return (
    <form
      className="flex flex-col gap-3 rounded-3xl border border-line bg-card p-3 has-[textarea:focus]:border-accent has-[textarea:focus]:ring-1 has-[textarea:focus]:ring-accent"
      onSubmit={(e) => {
        e.preventDefault()
        send(day)
      }}
    >
      <label className="flex flex-col gap-1">
        <span className="px-2 pt-1 text-lg font-bold">What did you eat, or do?</span>
        <textarea
          ref={textField}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || !hasKeyboard()) return
            e.preventDefault()
            e.currentTarget.form?.requestSubmit()
          }}
          rows={2}
          maxLength={1000}
          placeholder="Two eggs and toast. Ran 5 km in 28 min. Slept 7 h 20 min."
          className="field-sizing-content max-h-40 min-h-16 lg:min-h-9 w-full resize-none rounded-2xl bg-transparent px-2 py-1 text-base outline-none placeholder:text-ink-3"
        />
      </label>

      {examples && text === "" && photos.length === 0 && (
        <ul aria-label="Try one of these" className="flex flex-wrap gap-x-2 px-1">
          {examples.map((example) => (
            <li key={example}>
              <button type="button" className="group flex min-h-11 items-center text-left" onClick={() => setText(example)}>
                <span className="rounded-xl bg-accent-soft px-3 py-1.5 text-sm font-semibold text-accent group-active:opacity-70">{example}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {photos.length > 0 && (
        <ul className="flex gap-2 overflow-x-auto p-1">
          {photos.map((photo) => (
            <Photo key={`${photo.name}:${photo.lastModified}`} file={photo} onRemove={() => removePhoto(photo)} />
          ))}
        </ul>
      )}

      {problem && <Notice tone="care">{problem}</Notice>}

      <div className="flex items-center gap-1">
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            addPhotos(Array.from(e.target.files ?? []))
            // Choosing the same photo again must count as a change.
            e.target.value = ""
          }}
        />
        <IconButton label="Add photos" onClick={() => fileInput.current?.click()} disabled={isBusy}>
          <Camera className="size-6" />
        </IconButton>
        <Button look="quiet" className="px-3!" onClick={() => addByHand(day)} disabled={isBusy}>
          By hand
        </Button>
        <Button look="main" type="submit" className="ml-auto" isBusy={isBusy}>
          {step === "preparing" ? "Preparing" : step === "reading" ? "Reading" : "Add"}
        </Button>
      </div>
    </form>
  )
}

function Photo({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState<string>()

  useEffect(() => {
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])

  return (
    <li className="relative shrink-0">
      {/* Screenshots are very tall; the top is where the numbers usually are. */}
      <img src={url} alt={file.name} className="h-24 w-20 rounded-xl border border-line object-cover object-top" />
      <button
        type="button"
        aria-label={`Remove ${file.name}`}
        onClick={onRemove}
        className="absolute -top-2 -right-2 flex size-11 items-start justify-end"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-ink text-paper">
          <X className="size-4" />
        </span>
      </button>
    </li>
  )
}
