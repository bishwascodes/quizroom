import type { ReactNode } from 'react'
import type { LiveStatus } from '../../hooks/useSessionUpdates'
import type { Player } from '../../types/room'
import { plural } from '../../utils/format'
import PlayerAvatar from '../PlayerAvatar'

interface HostPlayersPanelProps {
  title: string
  players: Player[]
  live: LiveStatus
  idleMessage: string
}

function connectionMessage(live: LiveStatus, idleMessage: string): ReactNode {
  switch (live) {
    case 'connecting':
      return 'Connecting...'
    case 'reconnecting':
      return <span className="text-podium-gold">Connection lost. Reconnecting...</span>
    case 'offline':
      return (
        <span className="text-tile-red">
          Live updates stopped.{' '}
          <button type="button" onClick={() => window.location.reload()} className="font-semibold underline">
            Reload
          </button>{' '}
          to see new players.
        </span>
      )
    case 'live':
      return idleMessage
  }
}

export default function HostPlayersPanel({ title, players, live, idleMessage }: HostPlayersPanelProps) {
  return (
    <section
      aria-labelledby="players-title"
      className="flex min-h-64 flex-1 flex-col rounded-3xl border border-white/10 bg-night-card p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="players-title" className="font-display text-xl font-semibold text-white">
          {title}
        </h2>
        <p aria-live="polite" className="flex items-center gap-1.5 text-sm font-semibold text-green-400">
          <span className="size-2 rounded-full bg-green-400" aria-hidden="true" />
          {plural(players.length, 'player', 'players')}
        </p>
      </div>

      {players.length === 0 ? (
        <p className="mt-4 text-sm text-white/50">No one has joined yet.</p>
      ) : (
        <ul className="mt-4 flex flex-wrap content-start gap-2">
          {players.map((player) => (
            <li
              key={player.id}
              className="flex max-w-full animate-pop-in items-center gap-2 rounded-full bg-night-chip py-1 pr-3.5 pl-1"
            >
              <PlayerAvatar nickname={player.nickname} colorId={player.colorId} round />
              <span className="truncate text-sm font-semibold text-white">{player.nickname}</span>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-auto pt-6 text-xs text-white/50">{connectionMessage(live, idleMessage)}</p>
    </section>
  )
}
