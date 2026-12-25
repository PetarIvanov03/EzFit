import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister"
import { QueryClient, type InfiniteData } from "@tanstack/react-query"
import { PersistQueryClientProvider, type PersistedClient } from "@tanstack/react-query-persist-client"
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom"
import { ApiError } from "@/api/client"
import type { Day } from "@/api/types"
import { ComposerProvider } from "@/components/composer/ComposerProvider"
import { Layout } from "@/components/Layout"
import { ToastProvider } from "@/components/Toasts"
import { DayPage } from "@/pages/DayPage"
import { GoalsPage } from "@/pages/GoalsPage"
import { HistoryPage } from "@/pages/HistoryPage"
import { NotFoundPage } from "@/pages/NotFoundPage"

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
const persister = createSyncStoragePersister({
  storage: localStorage,
  key: "ezfit.days",
  deserialize: (text) => firstPageOnly(JSON.parse(text) as PersistedClient),
})

// Every kept page of days would be asked for again at the start, even those from months ago.
function firstPageOnly(client: PersistedClient): PersistedClient {
  for (const { queryKey, state } of client.clientState.queries) {
    if (queryKey[0] !== "days") continue
    const { pages, pageParams } = state.data as InfiniteData<Day[]>
    state.data = { pages: pages.slice(0, 1), pageParams: pageParams.slice(0, 1) }
  }
  return client
}

const router = createBrowserRouter([
  {
    element: (
      <ToastProvider>
        <ComposerProvider>
          <Layout />
        </ComposerProvider>
      </ToastProvider>
    ),
    children: [
      { path: "/", element: <DayPage /> },
      { path: "/day/:date", element: <DayPage /> },
      { path: "/history", element: <HistoryPage /> },
      { path: "/goals", element: <GoalsPage /> },
      // Addresses of the first version.
      { path: "/add", element: <Navigate to="/" replace /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
])

export default function App() {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: WEEK, buster: "1" }}>
      <RouterProvider router={router} />
    </PersistQueryClientProvider>
  )
}
