import { headerLinks } from '../data/homeContent'
import AdminLoginLink from './AdminLoginLink'
import Logo from './Logo'

export default function Header() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
      <Logo />

      <nav className="flex items-center gap-2 sm:gap-6">
        {/* Hidden on phones to keep the header on one line */}
        {headerLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            className="hidden text-sm text-muted transition-colors hover:text-ink sm:inline"
          >
            {link.label}
          </a>
        ))}

        <AdminLoginLink />
      </nav>
    </header>
  )
}
