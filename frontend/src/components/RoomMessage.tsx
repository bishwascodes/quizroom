import { Link } from 'react-router'

interface RoomMessageProps {
  title: string
  message: string
  code: string
}

/** Shown instead of the nickname form when the room can't be joined. */
export default function RoomMessage({ title, message, code }: RoomMessageProps) {
  return (
    <section
      role="alert"
      className="mx-auto w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-lg shadow-ink/5"
    >
      <p className="font-mono text-sm tracking-[0.3em] text-muted">{code}</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">{title}</h1>
      <p className="mt-2 text-sm text-muted">{message}</p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-dark"
      >
        Try another code
      </Link>
    </section>
  )
}
