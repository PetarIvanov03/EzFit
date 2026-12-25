import { useMutation } from "@tanstack/react-query"
import { useState } from "react"
import { Link } from "react-router-dom"
import { accountApi } from "@/api/account"
import { session } from "@/api/session"
import { AccountForm } from "@/components/account/AccountForm"
import { buttonClass } from "@/components/buttonClass"
import { EmailField, Field, PasswordField } from "@/components/Field"
import { usePageTitle } from "@/hooks/usePageTitle"
import { readFromLink } from "@/lib/link"

export function ResetPage() {
  usePageTitle("New password · EzFit")
  const [code, setCode] = useState(() => readFromLink("code"))
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const reset = useMutation({ mutationFn: accountApi.resetPassword, onSuccess: ({ token }) => session.start(token) })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl leading-tight">New password</h1>
        <p className="text-ink-2">Ask the person who invited you for a code. It works once, for a day.</p>
      </div>

      <AccountForm
        action="Save and sign in"
        error={reset.error}
        isBusy={reset.isPending}
        onSubmit={() => reset.mutate({ email, code, password })}
      >
        <Field
          label="Code"
          value={code}
          onChange={setCode}
          autoComplete="one-time-code"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={200}
        />
        <EmailField value={email} onChange={setEmail} />
        <PasswordField label="New password" isNew value={password} onChange={setPassword} />
      </AccountForm>

      <Link to="/sign-in" className={buttonClass("quiet")}>
        Back to sign in
      </Link>
    </div>
  )
}
