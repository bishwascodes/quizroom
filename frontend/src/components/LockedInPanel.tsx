import { formatSeconds } from '../utils/format'
import { LockIcon } from './icons'

interface LockedInPanelProps {
  chosenText: string
  timeMs: number
  /** Colour of the answer you picked */
  colorClass: string
}

export default function LockedInPanel({ chosenText, timeMs, colorClass }: LockedInPanelProps) {
  return (
    <section
      role="status"
      className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-white/10 bg-night-card px-6 py-10 text-center"
    >
      <span className={`flex size-16 items-center justify-center rounded-2xl ${colorClass}`}>
        <LockIcon className="size-7 text-white" />
      </span>
      <h2 className="mt-5 font-display text-3xl font-bold text-white">Answer locked in</h2>
      <p className="mt-3 max-w-60 text-white/60">
        You picked <strong className="text-white">{chosenText}</strong> in {formatSeconds(timeMs)}.
        Results show when time's up or everyone answers.
      </p>
    </section>
  )
}
