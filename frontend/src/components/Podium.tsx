import type { LeaderboardEntry } from '../types/game'
import { CrownIcon } from './icons'

interface PodiumProps {
  standings: LeaderboardEntry[]
}

// CSS order puts 1st in the middle; the DOM stays 1-2-3 for screen readers.
const places = [
  { bgClass: 'bg-podium-gold', heightClass: 'h-36 sm:h-44', orderClass: 'order-2' },
  { bgClass: 'bg-podium-silver', heightClass: 'h-28 sm:h-36', orderClass: 'order-1' },
  { bgClass: 'bg-podium-bronze', heightClass: 'h-20 sm:h-28', orderClass: 'order-3' },
]

export default function Podium({ standings }: PodiumProps) {
  const topThree = standings.slice(0, 3)

  return (
    <ol aria-label="Top three" className="flex w-full items-end justify-center gap-2 sm:gap-4">
      {topThree.map((entry, i) => {
        const place = places[i]
        const isWinner = i === 0
        return (
          <li key={entry.playerId} className={`flex max-w-32 min-w-0 flex-1 flex-col items-center ${place.orderClass}`}>
            {isWinner && <CrownIcon className="mb-2 size-6 text-podium-gold" />}
            <span className="mb-2 w-full truncate text-center text-sm font-semibold text-white">
              {entry.nickname}
              {entry.isYou && ' (you)'}
            </span>
            <div
              className={`flex w-full flex-col items-center justify-center rounded-xl text-ink ${place.bgClass} ${place.heightClass}`}
            >
              <span className="font-display text-4xl font-bold sm:text-5xl">
                <span className="sr-only">Place </span>
                {i + 1}
              </span>
              <span className="mt-1 text-xs font-medium tabular-nums">
                {entry.score.toLocaleString()}
                <span className="sr-only"> points</span>
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
