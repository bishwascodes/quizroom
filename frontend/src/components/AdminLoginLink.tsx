import { Link } from 'react-router'
import { adminLoginLink } from '../data/homeContent'

export default function AdminLoginLink() {
  return (
    <Link
      to={adminLoginLink.href}
      className="flex items-center gap-1.5 rounded-lg border border-ink/80 bg-white px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
    >
      <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 4-6 8-6s8 2 8 6" strokeLinecap="round" />
      </svg>
      {adminLoginLink.label}
    </Link>
  )
}
