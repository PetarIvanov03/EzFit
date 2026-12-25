import { createContext, useContext } from "react"

export interface Toast {
  text: string
  action?: { label: string; run: () => void }
}

export const ToastContext = createContext<(toast: Toast) => void>(() => {})

/** A short message at the bottom: it worked, or undo. Errors do not go here, they stay until read. */
export const useToast = () => useContext(ToastContext)
