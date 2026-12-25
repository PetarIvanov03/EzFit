import { useIsFetching, useIsMutating } from "@tanstack/react-query"
import { CalendarDays, Sun, Target } from "lucide-react"
import { NavLink, Outlet, ScrollRestoration } from "react-router-dom"
import { Notice } from "@/components/Notice"
import { useSlow } from "@/hooks/useSlow"

const places = [
  { to: "/", label: "Today", icon: Sun },
  { to: "/history", label: "History", icon: CalendarDays },
  { to: "/goals", label: "Goals", icon: Target },
]

export function Layout() {
  // Reading with AI is slow by itself and says so on its button.
  const saving = useIsMutating({ predicate: (mutation) => mutation.options.mutationKey?.[0] !== "read" })
  const isWaiting = useIsFetching() + saving > 0
  const isSlow = useSlow(isWaiting, 5000)

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto hidden w-full max-w-5xl items-center justify-between px-6 pt-6 md:flex">
        <span className="font-serif text-xl font-semibold">EzFit</span>
        <nav aria-label="Main" className="flex gap-1">
          {places.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className="flex min-h-11 items-center rounded-2xl px-4 font-semibold text-ink-2 hover:bg-well aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent"
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-6 md:pt-8 md:pb-12">
        {isSlow && (
          <div className="mb-4" role="status">
            <Notice>The server was asleep and is waking up. It can take up to a minute.</Notice>
          </div>
        )}
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {places.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className="group flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-ink-3">
            <span className="flex h-8 w-16 items-center justify-center rounded-full group-aria-[current=page]:bg-accent-soft group-aria-[current=page]:text-accent">
              <Icon className="size-6" aria-hidden />
            </span>
            <span className="text-xs font-semibold group-aria-[current=page]:text-accent">{label}</span>
          </NavLink>
        ))}
      </nav>
      <ScrollRestoration />
    </div>
  )
}
