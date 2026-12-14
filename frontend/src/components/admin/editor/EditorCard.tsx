import { useId, type ReactNode } from 'react'

interface EditorCardProps {
  title: string
  action?: ReactNode
  children: ReactNode
}

export default function EditorCard({ title, action, children }: EditorCardProps) {
  const headingId = useId()
  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm shadow-ink/5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={headingId} className="font-display text-lg font-semibold text-ink">
          {title}
        </h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}
