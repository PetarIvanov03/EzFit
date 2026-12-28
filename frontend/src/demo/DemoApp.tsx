import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createBrowserRouter, RouterProvider } from "react-router-dom"
import { ApiContext } from "@/api/context"
import { ComposerProvider } from "@/components/composer/ComposerProvider"
import { Layout } from "@/components/Layout"
import { ThemeChoice } from "@/components/ThemeChoice"
import { ToastProvider } from "@/components/Toasts"
import { createDemoApi } from "@/demo/api"
import { examples } from "@/demo/read"
import { BrokenPage } from "@/pages/BrokenPage"
import { DayPage } from "@/pages/DayPage"
import { GoalsPage } from "@/pages/GoalsPage"
import { HistoryPage } from "@/pages/HistoryPage"
import { NotFoundPage } from "@/pages/NotFoundPage"

// The same screens on made-up data: another answer to `Api`, an address of its own, nothing kept on the phone.
const api = createDemoApi()
const queryClient = new QueryClient()

const router = createBrowserRouter(
  [
    {
      element: (
        <ToastProvider>
          <ComposerProvider examples={examples}>
            <Layout banner={<Banner />} />
          </ComposerProvider>
        </ToastProvider>
      ),
      errorElement: <BrokenPage />,
      children: [
        { path: "/", element: <DayPage /> },
        { path: "/day/:date", element: <DayPage /> },
        { path: "/history", element: <HistoryPage /> },
        { path: "/goals", element: <DemoGoals /> },
        { path: "*", element: <NotFoundPage /> },
      ],
    },
  ],
  { basename: "/demo" },
)

export default function DemoApp() {
  return (
    <ApiContext value={api}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ApiContext>
  )
}

/** In the real app the theme is in Account, which the demo does not have. */
function DemoGoals() {
  return (
    <div className="flex flex-col gap-8">
      <GoalsPage />
      <div className="mx-auto w-full max-w-xl lg:hidden">
        <ThemeChoice />
      </div>
    </div>
  )
}

function Banner() {
  return (
    <div className="flex items-center justify-between gap-3 bg-accent-soft pr-2 pl-4 text-sm font-medium text-accent md:justify-center">
      <p className="py-2">Demo with made-up data. Nothing is saved.</p>
      {/* Out of the demo: another app on the same site, so a plain link that loads it. */}
      <a href="/" className="flex min-h-11 shrink-0 items-center px-2 font-bold underline underline-offset-4">
        Leave
      </a>
    </div>
  )
}
