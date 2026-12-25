import { useCallback, useRef, useState, type ReactNode } from "react"
import { ToastContext, type Toast } from "@/components/toast"

const SHOWN_MS = 7000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const show = useCallback((next: Toast) => {
    clearTimeout(timer.current)
    setToast(next)
    timer.current = setTimeout(() => setToast(null), SHOWN_MS)
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-4 md:bottom-6"
      >
        {toast && (
          <div className="pointer-events-auto flex min-h-12 items-center gap-2 rounded-2xl bg-ink pl-5 text-paper shadow-lg not-has-[button]:pr-5">
            <span className="py-2">{toast.text}</span>
            {toast.action && (
              <button
                type="button"
                className="min-h-12 px-5 font-bold underline underline-offset-4"
                onClick={() => {
                  setToast(null)
                  toast.action?.run()
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  )
}
