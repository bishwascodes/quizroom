import { adminLoginLink, headerLinks } from '../data/homeContent'
import Logo from './Logo'

export default function Header() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
      <Logo />

      <nav className="flex items-center gap-2 sm:gap-6">
        {/* Text links are hidden on small screens to keep the header on one line */}
        {headerLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            className="hidden text-sm text-muted transition-colors hover:text-ink sm:inline"
          >
            {link.label}
          </a>
        ))}

        <a
          href={adminLoginLink.href}
          className="flex items-center gap-1.5 rounded-lg border border-ink/80 bg-white px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
        >
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 4-6 8-6s8 2 8 6" strokeLinecap="round" />
          </svg>
          {adminLoginLink.label}
        </a>
      </nav>
    </header>
  )
}
