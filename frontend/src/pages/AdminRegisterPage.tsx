import { useState, type SubmitEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { useCurrentHost, useRegister } from '../api/auth'
import { ApiError } from '../api/client'
import AuthShowcasePanel from '../components/AuthShowcasePanel'
import Logo from '../components/Logo'
import { ACCOUNT_LIMITS, checkAccount, type AccountField, type AccountForm } from '../utils/accountRules'

const inputClass =
  'w-full rounded-xl border bg-white px-4 py-3 text-ink placeholder:text-gray-400 focus:ring-2 focus:outline-none'
const okBorder = 'border-gray-200 focus:border-brand focus:ring-brand/20'
const errorBorder = 'border-tile-red focus:border-tile-red focus:ring-tile-red/20'

interface FieldProps {
  id: AccountField
  label: string
  type: string
  autoComplete: string
  value: string
  error: string | undefined
  hint?: string
  placeholder?: string
  onChange: (value: string) => void
}

function Field({ id, label, type, autoComplete, value, error, hint, placeholder, onChange }: FieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className="mt-5 first:mt-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy}
        className={`${inputClass} ${error ? errorBorder : okBorder}`}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-tile-red">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export default function AdminRegisterPage() {
  const [form, setForm] = useState<AccountForm>({ displayName: '', email: '', password: '', confirmPassword: '' })
  // Field errors show after the first submit, then update as you type.
  const [triedSubmit, setTriedSubmit] = useState(false)
  const currentHost = useCurrentHost()
  const register = useRegister()

  // Also how we leave after a successful sign-up.
  if (currentHost.data) return <Navigate to="/admin" replace />

  const problems = triedSubmit ? checkAccount(form) : {}
  const serverError = register.error
  const serverField =
    serverError instanceof ApiError && serverError.field && serverError.field in form
      ? (serverError.field as AccountField)
      : null
  const fieldError = (field: AccountField) =>
    problems[field] ?? (serverField === field ? serverError?.message : undefined)
  // Errors not tied to a field (e.g. server down) go above the form.
  const formError =
    serverError && !serverField
      ? serverError instanceof ApiError && serverError.status < 500
        ? serverError.message
        : "Couldn't reach the server. Try again."
      : null

  function update(field: AccountField, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    register.reset()
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setTriedSubmit(true)
    if (Object.keys(checkAccount(form)).length > 0) return
    register.mutate({ displayName: form.displayName.trim(), email: form.email.trim(), password: form.password })
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <AuthShowcasePanel />

      <main className="flex flex-col px-4 py-8 sm:px-6">
        {/* the side panel with the logo is hidden on small screens */}
        <div className="lg:hidden">
          <Logo />
        </div>

        <div className="mx-auto my-auto w-full max-w-sm py-10">
          <h1 className="font-display text-3xl font-bold text-ink">Create your host account</h1>
          <p className="mt-2 text-sm text-muted">Make quizzes, host live games and keep every game's results.</p>

          <form onSubmit={handleSubmit} noValidate className="mt-6">
            {formError && (
              <p
                role="alert"
                className="mb-5 rounded-xl border border-tile-red/30 bg-tile-red/10 px-4 py-3 text-sm text-tile-red"
              >
                {formError}
              </p>
            )}

            <Field
              id="displayName"
              label="Your name"
              type="text"
              autoComplete="name"
              placeholder="Shown to you in the admin area"
              value={form.displayName}
              error={fieldError('displayName')}
              onChange={(v) => update('displayName', v)}
            />
            <Field
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              error={fieldError('email')}
              onChange={(v) => update('email', v)}
            />
            <Field
              id="password"
              label="Password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              error={fieldError('password')}
              hint={`At least ${ACCOUNT_LIMITS.minPassword} characters.`}
              onChange={(v) => update('password', v)}
            />
            <Field
              id="confirmPassword"
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              error={fieldError('confirmPassword')}
              onChange={(v) => update('confirmPassword', v)}
            />

            <button
              type="submit"
              disabled={register.isPending}
              className="mt-6 w-full rounded-xl bg-brand py-3.5 font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none disabled:cursor-wait disabled:opacity-70"
            >
              {register.isPending ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{' '}
            <Link to="/admin/login" className="font-semibold text-brand hover:text-brand-dark">
              Log in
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
