import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { buttonClass } from "@/components/buttonClass"
import { usePageTitle } from "@/hooks/usePageTitle"

export function PrivacyPage() {
  usePageTitle("Your data · EzFit")

  return (
    <main className="mx-auto flex max-w-xl flex-col items-start gap-6 px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <h1 className="text-3xl leading-tight">Your data</h1>

      <Part title="What is kept">
        Your e-mail, your password (only a hash of it, nobody can read it), what you log, your goals, age, weight and height if you
        fill them in, when the app was last used and how many times a day you use the AI. No ads, no trackers, no cookies.
      </Part>
      <Part title="Where">
        In a database at Neon, behind a server at Render. The pages come from Vercel. On your phone stay your sign-in and the last
        days, until you sign out, and light or dark if you have chosen one.
      </Part>
      <Part title="The AI">
        When you write a sentence or add a photo, it is sent to Google Gemini to be read, and Google handles it under{" "}
        <a
          href="https://ai.google.dev/gemini-api/terms"
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-accent underline underline-offset-4"
        >
          its own terms
        </a>
        . The app does not keep the photo. If you would rather not send something, add it by hand: that way nothing goes to Google.
      </Part>
      <Part title="Who sees it">
        Other people with an account do not see your entries. The person who runs the app sees your e-mail and when you last used it,
        and, like in every app, can reach the database itself.
      </Part>
      <Part title="Taking it with you, and deleting it">
        In Account you can download all your entries as a table and delete your account. Deleting removes everything at once; the
        database host may keep a technical history for a short time after that.
      </Part>

      <Link to="/" className={buttonClass("plain")}>
        Back to the app
      </Link>
    </main>
  )
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h2 className="text-lg">{title}</h2>
      <p className="text-ink-2">{children}</p>
    </section>
  )
}
