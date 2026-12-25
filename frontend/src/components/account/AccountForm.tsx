import type { ReactNode } from "react"
import { Button } from "@/components/Button"
import type { ButtonLook } from "@/components/buttonClass"
import { Notice } from "@/components/Notice"

interface AccountFormProps {
  children: ReactNode
  /** What the button says. */
  action: string
  look?: ButtonLook
  error: Error | null
  isBusy: boolean
  onSubmit: () => void
}

/** Empty fields and short passwords are caught by the browser, everything else by the server. */
export function AccountForm({ children, action, look = "main", error, isBusy, onSubmit }: AccountFormProps) {
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!isBusy) onSubmit()
      }}
    >
      {children}
      {error && <Notice tone="bad">{error.message}</Notice>}
      <Button look={look} type="submit" isBusy={isBusy}>
        {action}
      </Button>
    </form>
  )
}
