import { Link } from 'react-router'
import AdminLoginLink from './AdminLoginLink'
import Logo from './Logo'

interface SimpleHeaderProps {
  // admin-login when the message card below already offers a new code.
  action?: 'change-code' | 'admin-login'
}

export default function SimpleHeader({ action = 'change-code' }: SimpleHeaderProps) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
      <Logo />
      {action === 'admin-login' ? (
        <AdminLoginLink />
      ) : (
        <Link to="/" className="text-sm font-semibold text-brand hover:text-brand-dark">
          Use a different code
        </Link>
      )}
    </header>
  )
}
