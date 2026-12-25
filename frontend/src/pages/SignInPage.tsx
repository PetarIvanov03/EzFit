import { useMutation } from "@tanstack/react-query"
import { useState } from "react"
import { Link } from "react-router-dom"
import { accountApi } from "@/api/account"
import { session, useSession } from "@/api/session"
import { AccountForm } from "@/components/account/AccountForm"
import { buttonClass } from "@/components/buttonClass"
import { EmailField, PasswordField } from "@/components/Field"
import { Notice } from "@/components/Notice"
import { usePageTitle } from "@/hooks/usePageTitle"

export function SignInPage() {
  usePageTitle("Sign in · EzFit")
  const { message } = useSession()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const signIn = useMutation({ mutationFn: accountApi.signIn, onSuccess: ({ token }) => session.start(token) })

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl leading-tight">Sign in</h1>
      {message && !signIn.error && <Notice tone="care">{message}</Notice>}

      <AccountForm action="Sign in" error={signIn.error} isBusy={signIn.isPending} onSubmit={() => signIn.mutate({ email, password })}>
        <EmailField value={email} onChange={setEmail} />
        <PasswordField label="Password" value={password} onChange={setPassword} />
      </AccountForm>

      <div className="flex flex-col gap-3">
        <Link to="/register" className={buttonClass("plain")}>
          Make an account
        </Link>
        {/* Another app on the same site, so a plain link that loads it. */}
        <a href="/demo" className={buttonClass("plain")}>
          Look around in the demo
        </a>
        <Link to="/reset" className={buttonClass("quiet")}>
          I forgot my password
        </Link>
      </div>
    </div>
  )
}
