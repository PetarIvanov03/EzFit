import { useMutation, useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Link } from "react-router-dom"
import { accountApi } from "@/api/account"
import { session } from "@/api/session"
import { AccountForm } from "@/components/account/AccountForm"
import { buttonClass } from "@/components/buttonClass"
import { EmailField, Field, PasswordField } from "@/components/Field"
import { Notice } from "@/components/Notice"
import { usePageTitle } from "@/hooks/usePageTitle"
import { readFromLink } from "@/lib/link"

export function RegisterPage() {
  usePageTitle("New account · EzFit")
  const [inviteCode, setInviteCode] = useState(() => readFromLink("invite"))
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const options = useQuery({ queryKey: ["signUpOptions"], queryFn: accountApi.getSignUpOptions })
  const register = useMutation({ mutationFn: accountApi.register, onSuccess: ({ token }) => session.start(token) })

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl leading-tight">New account</h1>

      {options.data?.registration === "closed" ? (
        <Notice>New accounts are closed at the moment.</Notice>
      ) : (
        <AccountForm
          action="Make an account"
          error={register.error}
          isBusy={register.isPending}
          onSubmit={() => register.mutate({ email, password, inviteCode })}
        >
          {options.data?.registration !== "open" && (
            <Field
              label="Invite code"
              hint="From the person who invited you."
              value={inviteCode}
              onChange={setInviteCode}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={200}
            />
          )}
          <EmailField value={email} onChange={setEmail} />
          <PasswordField label="Password" isNew value={password} onChange={setPassword} />
          <p className="text-sm text-ink-2">
            What you log is kept on the server of the app. Text and photos that you give to the AI are sent to Google Gemini.{" "}
            <Link to="/privacy" className="font-semibold text-accent underline underline-offset-4">
              More about your data
            </Link>
          </p>
        </AccountForm>
      )}

      <Link to="/sign-in" className={buttonClass("quiet")}>
        I already have an account
      </Link>
    </div>
  )
}
