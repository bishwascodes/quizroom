import { Link } from 'react-router'
import Logo from './Logo'

export default function SimpleHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
      <Logo />
      <Link to="/" className="text-sm font-semibold text-brand hover:text-brand-dark">
        ← Use a different code
      </Link>
    </header>
  )
}
