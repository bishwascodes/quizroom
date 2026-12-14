import type { Room } from '../types/room'
import { CheckIcon } from './icons'
import StatBox from './StatBox'

const VISIBLE_PLAYER_COUNT = 4

interface RoomCardProps {
  room: Room
}

export default function RoomCard({ room }: RoomCardProps) {
  const visiblePlayers = room.players.slice(0, VISIBLE_PLAYER_COUNT)
  const hiddenPlayerCount = room.players.length - visiblePlayers.length

  return (
    <section
      aria-label="Room details"
      className="rounded-3xl bg-ink p-6 text-white shadow-xl shadow-ink/20 sm:p-8"
    >
      <span className="inline-flex items-center gap-1.5 rounded-full bg-tile-green/25 px-3 py-1 text-xs font-semibold text-green-300">
        <CheckIcon className="inline size-3.5" /> Room found
      </span>

      <p className="mt-5 font-mono text-sm tracking-[0.3em] text-white/60">{room.code}</p>
      <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{room.title}</h1>
      <p className="mt-1 text-sm text-white/60">
        {room.category} - hosted by {room.hostName}
      </p>

      <div className="mt-6 grid grid-cols-3 gap-2">
        <StatBox value={room.questionCount} label="questions" />
        <StatBox value={`${room.secondsPerQuestion}s`} label="per question" />
        <StatBox value={room.players.length} label="waiting" />
      </div>

      {room.players.length > 0 && (
        <ul aria-label="Players in the lobby" className="mt-6 flex flex-wrap gap-2">
          {visiblePlayers.map((player) => (
            <li
              key={player.id}
              className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold"
            >
              {player.nickname}
            </li>
          ))}
          {hiddenPlayerCount > 0 && (
            <li className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              +{hiddenPlayerCount} more
            </li>
          )}
        </ul>
      )}
    </section>
  )
}
