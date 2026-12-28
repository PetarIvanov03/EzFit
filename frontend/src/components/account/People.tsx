import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { accountApi, type Person } from "@/api/account"
import { Button } from "@/components/Button"
import { Notice } from "@/components/Notice"
import { Sheet } from "@/components/Sheet"
import { useToast } from "@/components/toast"
import { shortDay, toIso } from "@/lib/date"
import { linkWith } from "@/lib/link"

/** Only the owner of the app sees this: who has an account, inviting, and help with a forgotten password. */
export function People() {
  const people = useQuery({ queryKey: ["people"], queryFn: accountApi.getPeople })
  const [chosen, setChosen] = useState<Person | null>(null)

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg">People</h2>
      {people.error && <Notice tone="bad">{people.error.message}</Notice>}

      {people.data?.inviteCode && (
        <CopyLink label="Copy the invite link" link={linkWith("/register", "invite", people.data.inviteCode)} />
      )}

      <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-card px-4">
        {people.data?.people.map((person) => (
          <li key={person.id} className="flex min-h-16 items-center gap-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{person.email}</span>
              <span className="block text-sm text-ink-3">
                {person.lastUsedAt ? `Last used ${shortDay(toIso(new Date(person.lastUsedAt)))}` : "Signed out"}
              </span>
            </span>
            {person.isOwner ? (
              <span className="text-sm text-ink-3">You</span>
            ) : (
              <Button look="quiet" aria-label={`Help or remove ${person.email}`} onClick={() => setChosen(person)}>
                Manage
              </Button>
            )}
          </li>
        ))}
      </ul>

      {chosen && <PersonSheet person={chosen} onClose={() => setChosen(null)} />}
    </section>
  )
}

function PersonSheet({ person, onClose }: { person: Person; onClose: () => void }) {
  const client = useQueryClient()
  const toast = useToast()
  const [isRemoving, setIsRemoving] = useState(false)
  const reset = useMutation({ mutationFn: () => accountApi.createResetCode(person.id) })
  const remove = useMutation({
    mutationFn: () => accountApi.removePerson(person.id),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["people"] })
      onClose()
      toast({ text: "Account removed" })
    },
  })
  const error = reset.error ?? remove.error

  return (
    <Sheet title="Manage account" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="font-semibold break-words">{person.email}</p>
        {error && <Notice tone="bad">{error.message}</Notice>}

        {reset.data ? (
          <>
            <p className="text-ink-2">Send them this link. It works once, until tomorrow at this time.</p>
            <CopyLink label="Copy the link" link={linkWith("/reset", "code", reset.data.code)} />
          </>
        ) : (
          <Button onClick={() => reset.mutate()} isBusy={reset.isPending}>
            They forgot the password
          </Button>
        )}

        {isRemoving ? (
          <div className="flex flex-col gap-3 rounded-2xl bg-bad-soft p-4">
            <p className="font-medium text-bad">Everything this person has logged is deleted too and cannot come back.</p>
            <Button look="danger" onClick={() => remove.mutate()} isBusy={remove.isPending}>
              Remove for good
            </Button>
          </div>
        ) : (
          <Button look="danger" onClick={() => setIsRemoving(true)}>
            Remove this account
          </Button>
        )}
      </div>
    </Sheet>
  )
}

function CopyLink({ label, link }: { label: string; link: string }) {
  const toast = useToast()

  return (
    <div className="flex flex-col gap-2">
      {/* Can also be selected by hand, for browsers that do not let a page copy. */}
      <p className="rounded-xl bg-well px-3 py-2 text-sm break-all text-ink-2 select-all">{link}</p>
      <Button
        look="main"
        onClick={() => {
          navigator.clipboard.writeText(link).then(
            () => toast({ text: "Link copied" }),
            () => toast({ text: "Could not copy. Select the link above." }),
          )
        }}
      >
        {label}
      </Button>
    </div>
  )
}
