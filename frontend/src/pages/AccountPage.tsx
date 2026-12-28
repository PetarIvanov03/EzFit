import { useMutation, useQuery } from "@tanstack/react-query"
import { useState, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { accountApi } from "@/api/account"
import { useApi } from "@/api/context"
import { session } from "@/api/session"
import { AccountForm } from "@/components/account/AccountForm"
import { People } from "@/components/account/People"
import { Button } from "@/components/Button"
import { buttonClass } from "@/components/buttonClass"
import { PasswordField } from "@/components/Field"
import { Fold } from "@/components/Fold"
import { Notice } from "@/components/Notice"
import { ThemeChoice } from "@/components/ThemeChoice"
import { useToast } from "@/components/toast"
import { usePageTitle } from "@/hooks/usePageTitle"
import { readAllDays, toCsv } from "@/lib/csv"
import { toIso } from "@/lib/date"
import { reportUrl } from "@/lib/report"

export function AccountPage() {
  usePageTitle("Account · EzFit")
  const account = useQuery({ queryKey: ["account"], queryFn: accountApi.get })

  return (
    <div className="mx-auto grid w-full max-w-xl gap-8 lg:mx-0 lg:max-w-5xl lg:grid-cols-2">
      <div className="lg:col-span-2">
        <h1 className="text-3xl leading-tight">Account</h1>
        <p className="min-h-6 truncate text-ink-3">{account.data?.email}</p>
      </div>
      {account.error && (
        <div className="lg:col-span-2">
          <Notice tone="bad">{account.error.message}</Notice>
        </div>
      )}

      <div className="flex min-w-0 flex-col gap-8">
        {account.data?.isOwner && <People />}
        {/* On a computer it is always in the menu on the left. */}
        <div className="lg:hidden">
          <Part title="Look">
            <ThemeChoice />
          </Part>
        </div>
        <YourData />
      </div>

      <div className="flex min-w-0 flex-col gap-8">
        <Part title="Sign-in">
          <SignOut />
          <Fold title="Change password">
            <ChangePassword email={account.data?.email ?? ""} />
          </Fold>
          <Fold title="Delete account">
            <DeleteAccount />
          </Fold>
        </Part>
        <a
          className="inline-flex min-h-12 items-center self-start font-semibold text-accent underline underline-offset-4"
          href={reportUrl()}
          target="_blank"
          rel="noopener"
        >
          Report a problem
        </a>
      </div>
    </div>
  )
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg">{title}</h2>
      {children}
    </section>
  )
}

function YourData() {
  const api = useApi()
  const toast = useToast()
  const copy = useMutation({
    mutationFn: async () => {
      const link = document.createElement("a")
      link.href = URL.createObjectURL(new Blob([toCsv(await readAllDays(api))], { type: "text/csv" }))
      link.download = `ezfit-${toIso(new Date())}.csv`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
    },
    onSuccess: () => toast({ text: "Downloaded" }),
  })

  return (
    <Part title="Your data">
      {copy.error && <Notice tone="bad">{copy.error.message}</Notice>}
      <Button onClick={() => copy.mutate()} isBusy={copy.isPending}>
        Download all entries (CSV)
      </Button>
      <Link to="/privacy" className={buttonClass("quiet")}>
        What is kept and where
      </Link>
    </Part>
  )
}

function SignOut() {
  const everywhere = useMutation({
    mutationFn: accountApi.signOutEverywhere,
    onSuccess: () => session.end("You are signed out on all devices."),
  })

  return (
    <>
      {everywhere.error && <Notice tone="bad">{everywhere.error.message}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button
          className="flex-1 whitespace-nowrap"
          onClick={() => {
            // Works without internet too: this phone forgets the sign-in whether the server hears about it or not.
            void accountApi.signOut().catch(() => {})
            session.end()
          }}
        >
          Sign out
        </Button>
        <Button className="flex-1 whitespace-nowrap" onClick={() => everywhere.mutate()} isBusy={everywhere.isPending}>
          Sign out on all devices
        </Button>
      </div>
    </>
  )
}

function ChangePassword({ email }: { email: string }) {
  const toast = useToast()
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const change = useMutation({
    mutationFn: accountApi.changePassword,
    onSuccess: () => {
      setCurrentPassword("")
      setNewPassword("")
      toast({ text: "Password changed. Other devices are signed out." })
    },
  })

  return (
    <AccountForm
      action="Change password"
      error={change.error}
      isBusy={change.isPending}
      onSubmit={() => change.mutate({ currentPassword, newPassword })}
    >
      {/* Tells the phone's password manager whose password this is. */}
      <input hidden readOnly autoComplete="username" value={email} />
      <PasswordField label="Current password" value={currentPassword} onChange={setCurrentPassword} />
      <PasswordField label="New password" isNew value={newPassword} onChange={setNewPassword} />
    </AccountForm>
  )
}

function DeleteAccount() {
  const [password, setPassword] = useState("")
  const remove = useMutation({
    mutationFn: accountApi.delete,
    onSuccess: () => session.end("Your account and everything in it are deleted."),
  })

  return (
    <AccountForm
      action="Delete everything for good"
      look="danger"
      error={remove.error}
      isBusy={remove.isPending}
      onSubmit={() => remove.mutate(password)}
    >
      <p className="text-ink-2">
        Everything you have logged goes with it and cannot come back. Download your entries first if you want them.
      </p>
      <PasswordField label="Password" value={password} onChange={setPassword} />
    </AccountForm>
  )
}
