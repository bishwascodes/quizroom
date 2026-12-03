import LogoMark from './LogoMark'

interface GameHeaderProps {
  title: string
  code: string
  onLeave: () => void
}

export default function GameHeader({ title, code, onLeave }: GameHeaderProps) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <LogoMark />
        <span className="truncate font-semibold text-white">{title}</span>
        <span className="rounded-full bg-white/10 px-2.5 py-1 font-mono text-xs tracking-widest text-violet-200">
          {code}
        </span>
      </div>

      <button
        type="button"
        onClick={onLeave}
        className="shrink-0 rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
      >
        Leave game
      </button>
    </header>
  )
}
