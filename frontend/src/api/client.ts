/**
 * A request the backend answered with an error status (4xx / 5xx).
 * `message` is the server's explanation when it sent one, e.g.
 * "That nickname is already taken in this room."
 */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}

/** ASP.NET sends errors as "problem details": { title, status, detail? } */
interface ProblemDetails {
  title?: string
  detail?: string
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const problem = (await response.json()) as ProblemDetails
    if (problem.detail || problem.title) return problem.detail ?? problem.title!
  } catch {
    // No JSON body (e.g. a plain 404): fall through to the generic message.
  }
  return `Request failed (${response.status})`
}

/**
 * fetch() for our backend. Paths are relative ("/api/rooms/QZ4K7P"): in development
 * Vite forwards /api to the ASP.NET server (see `server.proxy` in vite.config.ts).
 * Throws ApiError for error statuses, and fetch's own TypeError if the server can't be reached.
 */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })

  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response))
  }
  return (await response.json()) as T
}
