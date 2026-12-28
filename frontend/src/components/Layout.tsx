import type { ReactNode } from "react"
import { CalendarDays, CircleUser, Sun, Target } from "lucide-react"
import { NavLink, Outlet, ScrollRestoration } from "react-router-dom"
import { AsleepNotice } from "@/components/AsleepNotice"
import { ThemeChoice } from "@/components/ThemeChoice"

const places = [
  { to: "/", label: "Today", icon: Sun },
  { to: "/history", label: "History", icon: CalendarDays },
  { to: "/goals", label: "Goals", icon: Target },
]
const account = { to: "/account", label: "Account", icon: CircleUser }

/** With a banner it is the demo, where nobody has an account. */
export function Layout({ banner }: { banner?: ReactNode }) {
  const shown = banner ? places : [...places, account]

  return (
    <div className="flex min-h-dvh flex-col">
      {banner && <div className="pt-[env(safe-area-inset-top)]">{banner}</div>}
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
        <header className="hidden border-line bg-card md:block md:max-lg:border-b lg:border-r">
          <div
            className={`flex gap-6 px-6 py-3 max-lg:items-center lg:sticky lg:top-0 lg:flex-col lg:px-3 lg:py-5 ${banner ? "lg:h-[calc(100dvh-2.75rem)]" : "lg:h-dvh"}`}
          >
            <span className="flex items-center gap-2.5 text-xl font-bold lg:px-3 lg:pb-1">
              <img src="/favicon.svg" alt="" className="size-8" />
              EzFit
            </span>
            <nav aria-label="Main" className="flex gap-1 lg:flex-col">
              {shown.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold text-ink-2 hover:bg-well aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent lg:min-h-10"
                >
                  <Icon className="size-5" aria-hidden />
                  {label}
                </NavLink>
              ))}
            </nav>
            {/* Below this width it is on the Account page. */}
            <div className="mt-auto max-lg:hidden">
              <ThemeChoice />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-6 md:pt-8 md:pb-12 lg:max-w-[84rem] lg:px-8 lg:pt-6">
          <div className="mb-4 empty:hidden">
            <AsleepNotice />
          </div>
          <Outlet />
        </main>
      </div>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {shown.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className="group flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-ink-3"
          >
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
