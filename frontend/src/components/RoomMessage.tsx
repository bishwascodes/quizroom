import type { ReactNode } from 'react'
import { Link } from 'react-router'

interface RoomMessageProps {
  icon: ReactNode
  title: string
  message: ReactNode
  onRetry?: () => void
}

const primaryButton =
  'inline-flex flex-1 items-center whitespace-nowrap justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none'
const secondaryButton =
  'inline-flex flex-1 items-center whitespace-nowrap justify-center rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none'

export default function RoomMessage({ icon, title, message, onRetry }: RoomMessageProps) {
  return (
    <section
      role="alert"
      className="mx-auto w-full max-w-lg rounded-3xl border border-gray-200 bg-white px-6 py-10 text-center shadow-xl shadow-ink/5 sm:px-8"
    >
      <span className="mx-auto flex size-20 items-center justify-center rounded-2xl border border-gray-100 bg-white shadow-md shadow-ink/5">
        {icon}
      </span>
      <h1 className="mt-6 font-display text-3xl font-bold text-balance text-ink">{title}</h1>
      <p className="mt-3 text-sm text-muted">{message}</p>

      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        {onRetry ? (
          <>
            <button type="button" onClick={onRetry} className={primaryButton}>
              Try again
            </button>
            <Link to="/#join" className={secondaryButton}>
              Enter a different code
            </Link>
          </>
        ) : (
          <>
            {/* /#join focuses the room-code box on the home page */}
            <Link to="/#join" className={primaryButton}>
              Enter a different code
            </Link>
            <Link to="/" className={secondaryButton}>
              Back to home
            </Link>
          </>
        )}
      </div>
    </section>
  )
}

export function RoomName({ title, code }: { title?: string; code: string }) {
  return (
    <>
      {title ? (
        <>
          "{title}" <span className="font-mono">({code})</span>
        </>
      ) : (
        <span className="font-mono">{code}</span>
      )}
    </>
  )
}
