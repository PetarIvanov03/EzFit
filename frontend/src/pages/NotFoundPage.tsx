import { Link } from "react-router-dom"
import { buttonClass } from "@/components/buttonClass"
import { usePageTitle } from "@/hooks/usePageTitle"

export function NotFoundPage() {
  usePageTitle("No such page · EzFit")

  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 py-10">
      <h1 className="text-3xl">There is no such page</h1>
      <p className="text-ink-2">The address may be mistyped, or from an older version of the app.</p>
      <Link to="/" className={buttonClass("main")}>
        Go to today
      </Link>
    </div>
  )
}
