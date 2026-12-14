import { Link } from 'react-router'
import { footerLinks } from '../data/homeContent'

const linkClass = 'text-brand underline underline-offset-2 hover:text-brand-dark'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>&copy; {year} Quizroom - Multiplayer trivia</p>

        <nav className="flex flex-wrap gap-x-4 gap-y-2">
          {footerLinks.map((link) =>
            // App routes go through the router; "#section" links stay plain anchors.
            link.href.startsWith('/') ? (
              <Link key={link.label} to={link.href} className={linkClass}>
                {link.label}
              </Link>
            ) : (
              <a key={link.label} href={link.href} className={linkClass}>
                {link.label}
              </a>
            ),
          )}
        </nav>
      </div>
    </footer>
  )
}
