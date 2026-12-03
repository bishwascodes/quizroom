interface GameTopBarProps {
  title: string
  questionNumber: number
  questionCount: number
  nickname: string
  score: number
  /**
   * brand – on the purple Get ready screen (pills)
   * dark  – on the dark question/result screens (plain text + progress bar)
   */
  variant?: 'brand' | 'dark'
}

/** Top bar shown during the game (after the lobby). */
export default function GameTopBar({
  title,
  questionNumber,
  questionCount,
  nickname,
  score,
  variant = 'brand',
}: GameTopBarProps) {
  const isDark = variant === 'dark'
  const progressPercent = Math.min(100, (questionNumber / questionCount) * 100)

  return (
    <header className="mx-auto grid w-full max-w-5xl grid-cols-[1fr_auto] items-center gap-3 px-4 py-4 sm:px-6 md:grid-cols-[1fr_auto_1fr]">
      <div className="flex min-w-0 items-center gap-3">
        <span className="truncate font-semibold text-white">{title}</span>
        {isDark ? (
          <span className="shrink-0 text-sm text-white/60">
            Question {questionNumber} of {questionCount}
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-ink/25 px-2.5 py-1 text-xs font-semibold text-white">
            Question {questionNumber} of {questionCount}
          </span>
        )}
      </div>

      {isDark ? (
        <div
          role="progressbar"
          aria-label="Quiz progress"
          aria-valuemin={0}
          aria-valuemax={questionCount}
          aria-valuenow={questionNumber}
          className="hidden h-1.5 w-56 overflow-hidden rounded-full bg-white/10 md:block lg:w-80"
        >
          <div
            className="h-full rounded-full bg-violet-400 transition-[width] duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      ) : (
        <span className="hidden md:block" />
      )}

      <span
        className={`shrink-0 justify-self-end rounded-full px-3.5 py-1.5 text-sm font-semibold text-white ${
          isDark ? 'bg-night-chip' : 'bg-ink/25'
        }`}
      >
        {nickname} · {score.toLocaleString()} pts
      </span>
    </header>
  )
}
