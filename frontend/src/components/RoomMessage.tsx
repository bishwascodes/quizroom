import { Link } from 'react-router'

interface RoomMessageProps {
  title: string
  message: string
  code: string
  /** Shows a "Try again" button (e.g. when the server couldn't be reached) */
  onRetry?: () => void
}

/** Shown instead of the nickname form when the room can't be joined or loaded. */
export default function RoomMessage({ title, message, code, onRetry }: RoomMessageProps) {
  return (
    <section
      role="alert"
      className="mx-auto w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-lg shadow-ink/5"
    >
      <p className="font-mono text-sm tracking-[0.3em] text-muted">{code}</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">{title}</h1>
      <p className="mt-2 text-sm text-muted">{message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            Try again
          </button>
        )}
        <Link
          to="/"
          className={`inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold ${
            onRetry
              ? 'border border-gray-200 text-ink hover:border-brand hover:text-brand'
              : 'bg-brand text-white hover:bg-brand-dark'
          }`}
        >
          Try another code
        </Link>
      </div>
    </section>
  )
}
