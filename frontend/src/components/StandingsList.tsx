import type { LeaderboardEntry } from '../types/game'

interface StandingsListProps {
  entries: LeaderboardEntry[]
  className?: string
}

export default function StandingsList({ entries, className = '' }: StandingsListProps) {
  return (
    <ol className={`flex flex-col gap-2 ${className}`}>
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
  )
}
