import { session } from "@/api/session"

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:5222/api"

// The free server sleeps when nobody uses it and needs up to a minute to wake up.
const TIMEOUT_MS = 90_000

/** The message is always a sentence that can be shown to the person. */
export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function request<T>(method: string, path: string, body?: object): Promise<T> {
  const headers = new Headers()
  const token = session.getToken()
  if (token) headers.set("Authorization", `Bearer ${token}`)

  const isForm = body instanceof FormData
  if (body && !isForm) headers.set("Content-Type", "application/json")

  let response: Response
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: isForm ? body : body && JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw new ApiError(
      navigator.onLine
        ? "The server did not answer. Nothing you typed is lost, try again in a minute."
        : "There is no internet right now. Nothing you typed is lost, try again when it is back.",
      0,
    )
  }

  // Too old, or signed out from another device. An answer to a sign-in that is already gone changes nothing.
  if (response.status === 401 && token && token === session.getToken()) session.end("You were signed out. Sign in again.")
  if (!response.ok) throw new ApiError(await readProblem(response), response.status)
  return (response.status === 204 ? null : await response.json()) as T
}

// The backend answers with ProblemDetails: "detail" is written for people, "errors" lists wrong fields.
async function readProblem(response: Response): Promise<string> {
  const problem = (await response.json().catch(() => null)) as {
    detail?: string
    errors?: Record<string, string[]>
  } | null

  if (response.status === 401) return "You are signed out."
  if (response.status === 404) return "This is not there any more. It may have been deleted on another device."

  const wrongField = Object.values(problem?.errors ?? {})[0]?.[0]
  return problem?.detail ?? wrongField ?? "Something went wrong on the server. Try again in a minute."
}
