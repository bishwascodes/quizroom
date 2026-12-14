import { Link } from 'react-router'
import LogoMark from './LogoMark'

interface LogoProps {
  tone?: 'dark' | 'light'
}

export default function Logo({ tone = 'dark' }: LogoProps) {
  return (
    <Link to="/" className="flex items-center gap-2">
      <LogoMark />
      <span className={`font-display text-lg font-bold ${tone === 'light' ? 'text-white' : 'text-ink'}`}>
        Quizroom
      </span>
    </Link>
  )
}
