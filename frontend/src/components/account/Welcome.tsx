import { Navigate, Outlet } from "react-router-dom"
import { useSession } from "@/api/session"
import { AsleepNotice } from "@/components/AsleepNotice"
import { Remaining } from "@/components/day/Remaining"

// Made-up numbers, only to show what the app answers.
const sampleSums = {
  meals: 2,
  kcal: 1010,
  protein: 60,
  carbs: 140,
  fats: 23,
  workouts: 0,
  burned: 0,
  sleepMin: null,
  sleepScore: null,
}
const sampleGoals = { kcalTarget: 2100, proteinTarget: 130, carbsTarget: 225, fatsTarget: 75 }

/** Around the pages for somebody who is not signed in. */
export function Welcome() {
  if (useSession().token) return <Navigate to="/" replace />

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <Sample />
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-4">
          <img src="/favicon.svg" alt="" className="size-14" />
          <div>
            <p className="text-2xl leading-tight font-bold">EzFit</p>
            <p className="text-ink-3">Food, sleep and sport in one sentence.</p>
          </div>
        </div>
        <AsleepNotice />
        <Outlet />
      </main>
    </div>
  )
}

/** The empty half of a wide screen shows what is behind the door. */
function Sample() {
  return (
    <div className="hidden flex-col justify-center gap-8 bg-accent-soft px-12 lg:flex" aria-hidden>
      <p className="mx-auto w-full max-w-md text-4xl leading-tight font-bold text-balance">How much can I still eat today?</p>
      <div className="mx-auto w-full max-w-md">
        <Remaining sums={sampleSums} goals={sampleGoals} isToday />
      </div>
      <p className="mx-auto w-full max-w-md text-lg text-ink-2">
        Write “two eggs and toast” or take a photo. Check the numbers, save, done.
      </p>
    </div>
  )
}
