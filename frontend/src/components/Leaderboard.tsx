import type { LeaderboardEntry } from '../types/game'
import { ordinal } from '../utils/format'
import { BoltIcon } from './icons'

interface LeaderboardProps {
  entries: LeaderboardEntry[]
  /** Line at the bottom, e.g. "Waiting for the host…" */
  footer: string
}

function encouragement(you: LeaderboardEntry, ahead: LeaderboardEntry): string {
  const gap = ahead.score - you.score
  const place = ordinal(ahead.rank)
  if (gap === 0) return `You're tied with ${place} place. Keep going!`
  return `Only ${gap.toLocaleString()} points behind ${place} place. You've got this!`
}

export default function Leaderboard({ entries, footer }: LeaderboardProps) {
  const you = entries.find((entry) => entry.isYou)
  const ahead = you && you.rank > 1 ? entries[you.rank - 2] : undefined

  return (
    <section className="flex flex-col rounded-3xl border border-white/10 bg-night-card p-5 sm:p-6">
      <h2 className="font-display text-2xl font-semibold text-white">Leaderboard</h2>

      <ol className="mt-5 flex flex-col gap-2">
        {entries.map((entry) => (
          <li
            key={entry.playerId}
            aria-current={entry.isYou ? 'true' : undefined}
            className={`flex items-center gap-4 rounded-xl px-4 py-2.5 text-white ${
              entry.isYou ? 'bg-brand' : 'bg-night-chip'
            }`}
          >
            <span className={`w-5 text-sm font-bold ${entry.isYou ? 'text-white' : 'text-violet-300'}`}>
              {entry.rank}
            </span>
            <span className="min-w-0 flex-1 truncate font-semibold">
              {entry.nickname}
              {entry.isYou && ' (you)'}
            </span>
            <span className="font-semibold tabular-nums">{entry.score.toLocaleString()}</span>
          </li>
        ))}
      </ol>

      {you && ahead && (
        <p className="mt-3 flex items-center gap-3 rounded-xl bg-night-chip px-4 py-3 text-sm text-white">
          <BoltIcon className="size-4 shrink-0 text-violet-300" />
          {encouragement(you, ahead)}
        </p>
      )}

      <p className="mt-auto flex items-center justify-center gap-2 pt-8 text-sm text-white/60">
        <span className="size-2 animate-pulse rounded-full bg-violet-400" aria-hidden="true" />
        {footer}
      </p>
    </section>
  )
}
