export class ApiError extends Error {
  readonly status: number
  readonly field: string | undefined

  constructor(status: number, message: string, field?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.field = field
  }
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

interface ProblemDetails {
  title?: string
  detail?: string
  // our own extension, not part of the standard
  field?: string
}

async function readError(response: Response): Promise<ApiError> {
  try {
    const problem = (await response.json()) as ProblemDetails
    const message = problem.detail ?? problem.title
    if (message) return new ApiError(response.status, message, problem.field)
  } catch {
    // No JSON body (e.g. a plain 404): fall through to the generic message.
  }
  return new ApiError(response.status, `Request failed (${response.status})`)
}

// Relative paths: in dev, Vite proxies /api to the ASP.NET server.
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })

  if (!response.ok) {
    throw await readError(response)
  }
  // 204 No Content (e.g. logout) has no body to parse.
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
