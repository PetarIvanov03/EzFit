// The same shapes the backend speaks (backend/EzFit/EzFit/DTOs). A field of another kind of entry is
// simply missing.

export type EntryType = "meal" | "activity" | "sleep" | "note"

export interface EntryData {
  type: EntryType
  title?: string | null
  /** What the person's clock showed, "13:05". */
  time?: string | null

  foodKcal?: number | null
  protein?: number | null
  fats?: number | null
  carbs?: number | null

  activityKcal?: number | null
  durationMin?: number | null
  distanceKm?: number | null
  avgHr?: number | null
  maxHr?: number | null
  elevationM?: number | null
  steps?: number | null

  totalSleepMin?: number | null
  deepMin?: number | null
  remMin?: number | null
  lightMin?: number | null
  sleepScore?: number | null
}

export interface DatedEntry extends EntryData {
  /** "2026-12-25" */
  date: string
}

export interface Entry extends DatedEntry {
  id: number
}

export interface NewEntry extends DatedEntry {
  /** Made on the phone: sending the same entry again saves it once. */
  clientId: string
  /** Sleep only: takes the place of the sleep already saved for that day. */
  replacesSleep?: boolean
}

export interface Draft extends DatedEntry {
  needsReview: boolean
}

export interface Day {
  date: string
  entries: Entry[]
}

export interface Goals {
  kcalTarget: number
  proteinTarget: number
  carbsTarget: number
  fatsTarget: number
  age?: number | null
  weightKg?: number | null
  heightCm?: number | null
  gender?: "male" | "female" | null
}

export interface ReadResult {
  drafts: Draft[]
  rejectionReasons: string[]
}

/** Everything the screens need from outside. The real one is server.ts. */
export interface Api {
  /** The newest days that have something in them, newest first; `before` reads further back. */
  getDays(count: number, before?: string): Promise<Day[]>
  getDay(date: string): Promise<Day>
  addEntries(entries: NewEntry[]): Promise<Entry[]>
  updateEntry(id: number, entry: DatedEntry): Promise<Entry>
  deleteEntry(id: number): Promise<void>

  getGoals(): Promise<Goals | null>
  saveGoals(goals: Goals): Promise<Goals>

  /** Reads text and photos with AI. Nothing is saved: the answer is a draft to check. */
  read(message: string, photos: File[]): Promise<ReadResult>
}
