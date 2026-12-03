import type { Player } from '../types/room'
import PlayerAvatar from './PlayerAvatar'

interface LobbyPlayerListProps {
  /** You — always shown first and highlighted */
  you: Player
  /** Everyone else in the lobby */
  others: Player[]
}

export default function LobbyPlayerList({ you, others }: LobbyPlayerListProps) {
  const total = others.length + 1

  return (
    <section className="flex-1 rounded-3xl border border-white/10 bg-night-card p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-semibold text-white">In the lobby</h2>
        <p aria-live="polite" className="flex items-center gap-1.5 text-sm font-semibold text-green-400">
          <span className="size-2 rounded-full bg-green-400" aria-hidden="true" />
          {total} {total === 1 ? 'player' : 'players'}
        </p>
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <li className="flex items-center gap-2.5 rounded-xl bg-brand/30 px-3 py-2.5 ring-1 ring-violet-400">
          <PlayerAvatar nickname={you.nickname} colorId={you.colorId} />
          <span className="min-w-0 text-sm leading-tight font-semibold break-words text-white">
            {you.nickname} <span className="text-white/80">(you)</span>
          </span>
        </li>

        {others.map((player) => (
          <li
            key={player.id}
            className="flex animate-pop-in items-center gap-2.5 rounded-xl bg-night-chip px-3 py-2.5"
          >
            <PlayerAvatar nickname={player.nickname} colorId={player.colorId} />
            <span className="min-w-0 truncate text-sm font-semibold text-white">
              {player.nickname}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
