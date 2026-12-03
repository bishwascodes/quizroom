import { Link } from 'react-router'
import LogoMark from './LogoMark'

export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-lg font-bold text-ink">Quizroom</span>
    </Link>
  )
}
