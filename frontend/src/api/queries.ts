import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useApi } from "@/api/context"
import type { DatedEntry, Day, Goals, NewEntry } from "@/api/types"

const PAGE = 30

/** The newest days, in pages. Almost everything on the screens comes from here, so it is asked once. */
export function useDays() {
  const api = useApi()
  const query = useInfiniteQuery({
    queryKey: ["days"],
    queryFn: ({ pageParam }) => api.getDays(PAGE, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.length === PAGE ? page.at(-1)?.date : undefined),
  })

  return { ...query, days: query.data?.pages.flat() }
}

/** One day: from the list when it reaches that far back, otherwise asked for separately. */
export function useDay(date: string) {
  const api = useApi()
  const list = useDays()
  const oldest = list.days?.at(-1)?.date
  const isListed = list.days !== undefined && (!list.hasNextPage || (oldest !== undefined && date >= oldest))

  const single = useQuery({
    queryKey: ["day", date],
    queryFn: () => api.getDay(date),
    enabled: list.days !== undefined && !isListed,
  })

  if (list.days === undefined || isListed) {
    const day: Day | undefined = list.days && (list.days.find((d) => d.date === date) ?? { date, entries: [] })
    return { day, error: list.error, refetch: list.refetch }
  }
  return { day: single.data, error: single.error, refetch: single.refetch }
}

export function useGoals() {
  const api = useApi()
  return useQuery({ queryKey: ["goals"], queryFn: () => api.getGoals() })
}

export function useSaveGoals() {
  const api = useApi()
  const client = useQueryClient()
  return useMutation({
    mutationFn: (goals: Goals) => api.saveGoals(goals),
    onSuccess: (goals) => client.setQueryData(["goals"], goals),
  })
}

/** Finishes when the new list is here, so a saved entry is on the screen the moment "Saved" shows. */
function useEntryMutation<T, R>(mutationFn: (input: T) => Promise<R>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ["days"] }),
        client.invalidateQueries({ queryKey: ["day"] }),
      ]),
  })
}

export function useAddEntries() {
  const api = useApi()
  return useEntryMutation((entries: NewEntry[]) => api.addEntries(entries))
}

export function useUpdateEntry() {
  const api = useApi()
  return useEntryMutation(({ id, entry }: { id: number; entry: DatedEntry }) => api.updateEntry(id, entry))
}

export function useDeleteEntry() {
  const api = useApi()
  return useEntryMutation((id: number) => api.deleteEntry(id))
}
