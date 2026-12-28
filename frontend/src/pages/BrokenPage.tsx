import { buttonClass } from "@/components/buttonClass"
import { usePageTitle } from "@/hooks/usePageTitle"

/** A mistake in the app itself. Without this page the router shows a text for programmers. */
export function BrokenPage() {
  usePageTitle("Something went wrong · EzFit")

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-4">
      <img src="/favicon.svg" alt="" className="size-14" />
      <h1 className="text-3xl leading-tight">Something went wrong</h1>
      <p className="text-ink-2">What you have saved is safe. Open the page again, and if it stays like this, tell the person who invited you.</p>
      <button type="button" className={buttonClass("main")} onClick={() => location.reload()}>
        Open again
      </button>
    </main>
  )
}
