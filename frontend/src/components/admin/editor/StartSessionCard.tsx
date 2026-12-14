import { plural } from '../../../utils/format'
import { PlayIcon } from '../../icons'

interface StartSessionCardProps {
  questionCount: number
  onStart: () => void
  blockedReason?: string
}

export default function StartSessionCard({ questionCount, onStart, blockedReason }: StartSessionCardProps) {
  return (
    <section aria-labelledby="start-session" className="rounded-2xl bg-ink p-5 text-white sm:p-6">
      <h2 id="start-session" className="font-display text-lg font-semibold">
        Ready to play?
      </h2>
      <p className="mt-1 text-sm text-white/70">
        Start a live session and players join with a room code. This quiz has{' '}
        {plural(questionCount, 'question', 'questions')}.
      </p>

      <button
        type="button"
        onClick={onStart}
        disabled={blockedReason !== undefined}
        aria-describedby={blockedReason ? 'start-session-blocked' : undefined}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
      >
        <PlayIcon className="size-3" />
        Start live session
      </button>
      {blockedReason && (
        <p id="start-session-blocked" className="mt-2 text-xs text-white/60">
          {blockedReason}
        </p>
      )}
    </section>
  )
}
