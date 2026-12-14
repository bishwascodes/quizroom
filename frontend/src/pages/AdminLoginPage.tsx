import { useState, type SubmitEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { useCurrentHost, useLogin } from '../api/auth'
import { ApiError } from '../api/client'
import AuthShowcasePanel from '../components/AuthShowcasePanel'
import Logo from '../components/Logo'
import { EMAIL_PATTERN } from '../utils/accountRules'

function checkForm(email: string, password: string): string | null {
  if (email.trim() === '') return 'Enter your email address.'
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address, like host@example.com.'
  if (password === '') return 'Enter your password.'
  return null
}

function loginErrorMessage(error: Error): string {
  if (error instanceof ApiError && error.status < 500) return error.message
  return "Couldn't reach the server. Try again."
}

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)
  const currentHost = useCurrentHost()
  const login = useLogin()

  if (currentHost.data) return <Navigate to="/admin" replace />

  const error = formError ?? (login.error ? loginErrorMessage(login.error) : null)

  function clearErrors() {
    setFormError(null)
    login.reset()
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = checkForm(email, password)
    if (problem) {
      setFormError(problem)
      return
    }
    clearErrors()
    // No navigate here: once useLogin stores the host, the check above redirects.
    login.mutate({ email: email.trim(), password, rememberMe })
  }

  const inputClass =
    'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-ink placeholder:text-gray-400 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none'

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <AuthShowcasePanel />

      <main className="flex flex-col px-4 py-8 sm:px-6">
        {/* the side panel with the logo is hidden on small screens */}
        <div className="lg:hidden">
          <Logo />
        </div>

        <div className="mx-auto my-auto w-full max-w-sm py-10">
          <h1 className="font-display text-3xl font-bold text-ink">Welcome back</h1>
          <p className="mt-2 text-sm text-muted">Log in to manage and host your quizzes.</p>

          <form onSubmit={handleSubmit} noValidate className="mt-6">
            {error && (
              <p
                id="login-error"
                role="alert"
                className="mb-5 flex items-center gap-2 rounded-xl border border-tile-red/30 bg-tile-red/10 px-4 py-3 text-sm text-tile-red"
              >
                <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v4.5M12 16h.01" strokeLinecap="round" />
                </svg>
                {error}
              </p>
            )}

            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                clearErrors()
              }}
              aria-invalid={error !== null}
              aria-describedby={error ? 'login-error' : undefined}
              className={inputClass}
            />

            <div className="mt-5 mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="text-sm font-semibold text-ink">
                Password
              </label>
              <span className="text-xs text-muted">Forgot? (coming soon)</span>
            </div>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                clearErrors()
              }}
              aria-invalid={error !== null}
              aria-describedby={error ? 'login-error' : undefined}
              className={inputClass}
            />

            <label className="mt-5 flex w-fit cursor-pointer items-center gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="size-4 accent-brand"
              />
              Keep me signed in
            </label>

            <button
              type="submit"
              disabled={login.isPending}
              className="mt-6 w-full rounded-xl bg-brand py-3.5 font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none disabled:cursor-wait disabled:opacity-70"
            >
              {login.isPending ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            New host?{' '}
            <Link to="/admin/register" className="font-semibold text-brand hover:text-brand-dark">
              Create an account
            </Link>
          </p>
          <p className="mt-3 text-center">
            <Link to="/" className="text-sm text-muted underline hover:text-ink">
              Back to join a game
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
