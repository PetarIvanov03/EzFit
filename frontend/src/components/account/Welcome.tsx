import { Navigate, Outlet } from "react-router-dom"
import { useSession } from "@/api/session"
import { AsleepNotice } from "@/components/AsleepNotice"

/** Around the pages for somebody who is not signed in. */
export function Welcome() {
  if (useSession().token) return <Navigate to="/" replace />

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-4">
        <img src="/favicon.svg" alt="" className="size-14" />
        <div>
          <p className="font-serif text-2xl leading-tight font-semibold">EzFit</p>
          <p className="text-ink-3">Food, sleep and sport in one sentence.</p>
        </div>
      </div>
      <AsleepNotice />
      <Outlet />
    </main>
  )
}
