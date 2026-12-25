import { request } from "@/api/client"

export interface Account {
  email: string
  isOwner: boolean
}

export interface SignedIn {
  token: string
  account: Account
}

export interface Person extends Account {
  id: number
  registeredAt: string
  lastUsedAt?: string | null
}

export interface People {
  /** Missing when everybody can make an account. */
  inviteCode?: string | null
  people: Person[]
}

export const accountApi = {
  getSignUpOptions: () => request<{ registration: "closed" | "invite" | "open" }>("GET", "/auth/options"),
  register: (input: { email: string; password: string; inviteCode: string }) => request<SignedIn>("POST", "/auth/register", input),
  signIn: (input: { email: string; password: string }) => request<SignedIn>("POST", "/auth/sign-in", input),
  resetPassword: (input: { email: string; code: string; password: string }) => request<SignedIn>("POST", "/auth/reset", input),

  get: () => request<Account>("GET", "/account"),
  changePassword: (input: { currentPassword: string; newPassword: string }) => request<null>("POST", "/account/password", input),
  signOut: () => request<null>("POST", "/account/sign-out"),
  signOutEverywhere: () => request<null>("POST", "/account/sign-out-everywhere"),
  delete: (password: string) => request<null>("POST", "/account/delete", { password }),

  // Only for the owner of the app.
  getPeople: () => request<People>("GET", "/people"),
  createResetCode: (id: number) => request<{ code: string; expiresAt: string }>("POST", `/people/${id}/reset-code`),
  removePerson: (id: number) => request<null>("DELETE", `/people/${id}`),
}
