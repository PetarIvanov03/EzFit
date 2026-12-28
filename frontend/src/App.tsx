import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister"
import { QueryClient, type InfiniteData, type Query } from "@tanstack/react-query"
import { PersistQueryClientProvider, type PersistedClient } from "@tanstack/react-query-persist-client"
import { createBrowserRouter, Navigate, RouterProvider, type RouteObject } from "react-router-dom"
import { ApiError } from "@/api/client"
import { session, useSession } from "@/api/session"
import type { Day } from "@/api/types"
import { Welcome } from "@/components/account/Welcome"
import { ComposerProvider } from "@/components/composer/ComposerProvider"
import { Layout } from "@/components/Layout"
import { ToastProvider } from "@/components/Toasts"
import { AccountPage } from "@/pages/AccountPage"
import { BrokenPage } from "@/pages/BrokenPage"
import { DayPage } from "@/pages/DayPage"
import { GoalsPage } from "@/pages/GoalsPage"
import { HistoryPage } from "@/pages/HistoryPage"
import { NotFoundPage } from "@/pages/NotFoundPage"
import { PrivacyPage } from "@/pages/PrivacyPage"
import { RegisterPage } from "@/pages/RegisterPage"
import { ResetPage } from "@/pages/ResetPage"
import { SignInPage } from "@/pages/SignInPage"

const WEEK = 7 * 24 * 60 * 60 * 1000

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: WEEK,
      // Without internet it says so at once instead of waiting in silence.
      networkMode: "always",
      refetchOnReconnect: true,
      // A refusal stays a refusal; a server that is waking up answers the second or third time.
      retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
    mutations: { networkMode: "always" },
  },
})

// The last known days are kept on the phone, so the app opens with numbers and not with a spinner
// while the free server wakes up.
const DAYS_KEY = "ezfit.days"
const persister = createSyncStoragePersister({
  storage: localStorage,
  key: DAYS_KEY,
  deserialize: (text) => firstPageOnly(JSON.parse(text) as PersistedClient),
})

const KEPT = ["days", "day", "goals"]

// Every kept page of days would be asked for again at the start, even those from months ago.
function firstPageOnly(client: PersistedClient): PersistedClient {
  for (const { queryKey, state } of client.clientState.queries) {
    if (queryKey[0] !== "days") continue
    const { pages, pageParams } = state.data as InfiniteData<Day[]>
    state.data = { pages: pages.slice(0, 1), pageParams: pageParams.slice(0, 1) }
  }
  return client
}

// A sentence that is not sent yet.
const TEXT_KEY = "ezfit.text"

// What one person logged or started to write must not wait there for the next one on the same phone.
session.subscribe(() => {
  queryClient.clear()
  localStorage.removeItem(DAYS_KEY)
  localStorage.removeItem(TEXT_KEY)
})

function SignedIn() {
  if (!useSession().token) return <Navigate to="/sign-in" replace />

  return (
    <ToastProvider>
      <ComposerProvider textKey={TEXT_KEY}>
        <Layout />
      </ComposerProvider>
    </ToastProvider>
  )
}

const routes = [
  {
    element: <Welcome />,
    errorElement: <BrokenPage />,
    children: [
      { path: "/sign-in", element: <SignInPage /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/reset", element: <ResetPage /> },
    ],
  },
  { path: "/privacy", element: <PrivacyPage /> },
  {
    element: <SignedIn />,
    errorElement: <BrokenPage />,
    children: [
      { path: "/", element: <DayPage /> },
      { path: "/day/:date", element: <DayPage /> },
      { path: "/history", element: <HistoryPage /> },
      { path: "/goals", element: <GoalsPage /> },
      { path: "/account", element: <AccountPage /> },
      // Addresses of the first version.
      { path: "/add", element: <Navigate to="/" replace /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
] satisfies RouteObject[]

// Made when the app is shown: on /demo this file is loaded too, and there the address belongs to the demo.
let router: ReturnType<typeof createBrowserRouter> | undefined

const persistOptions = {
  persister,
  maxAge: WEEK,
  buster: "1",
  dehydrateOptions: {
    shouldDehydrateQuery: ({ queryKey, state }: Query) => state.status === "success" && KEPT.includes(String(queryKey[0])),
  },
}

export default function App() {
  router ??= createBrowserRouter(routes)

  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <RouterProvider router={router} />
    </PersistQueryClientProvider>
  )
}
