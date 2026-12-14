import type { ReactNode } from 'react'

interface ComingSoonButtonProps {
  className: string
  children: ReactNode
  reason?: string
}

// aria-disabled, not disabled, so the tooltip still shows and it stays focusable.
export default function ComingSoonButton({ className, children, reason = 'Coming soon' }: ComingSoonButtonProps) {
  return (
    <button
      type="button"
      aria-disabled="true"
      title={reason}
      onClick={(event) => event.preventDefault()}
      className={`cursor-not-allowed opacity-50 ${className}`}
    >
      {children}
      <span className="sr-only"> ({reason.toLowerCase()})</span>
    </button>
  )
}
