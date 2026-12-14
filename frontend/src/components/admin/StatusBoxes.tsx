import type { ReactNode } from 'react'

export function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-muted">
      {message}{' '}
      <button type="button" onClick={onRetry} className="font-semibold text-brand hover:text-brand-dark">
        Try again
      </button>
    </div>
  )
}

export function EmptyBox({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-gray-300 p-8 text-center text-sm text-muted">{children}</p>
  )
}
