import { Link } from 'react-router'
import { usePlayerSession } from '../context/playerSession'
import type { LeaderboardEntry } from '../types/game'
import type { Room } from '../types/room'
import { plural } from '../utils/format'
import Podium from './Podium'
import { RoomName } from './RoomMessage'
import StandingsList from './StandingsList'

interface FinishedRoomResultsProps {
  room: Room
  standings: LeaderboardEntry[]
}

const primaryButton =
  'inline-flex flex-1 items-center whitespace-nowrap justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none'
const secondaryButton =
  'inline-flex flex-1 items-center whitespace-nowrap justify-center rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none'

// Podium and StandingsList are styled for dark backgrounds, hence the dark card.
export default function FinishedRoomResults({ room, standings }: FinishedRoomResultsProps) {
  const { session } = usePlayerSession()
  const winner = standings[0]

  // Nicknames are unique per room, so we can mark your row.
  const yourNickname = session?.roomCode === room.code ? session.nickname.toLowerCase() : null
  const entries = standings.map((entry) => ({ ...entry, isYou: entry.nickname.toLowerCase() === yourNickname }))

  return (
    <section aria-labelledby="final-results-title" className="mx-auto w-full max-w-3xl">
      <div className="text-center">
        <p className="text-xs font-semibold tracking-widest text-brand uppercase">This quiz is over</p>
        <h1 id="final-results-title" className="mt-2 font-display text-4xl font-bold text-balance text-ink sm:text-5xl">
          {winner ? `${winner.nickname} wins!` : 'Final results'}
        </h1>
        <p className="mt-3 text-sm text-muted">
          <RoomName title={room.title} code={room.code} /> has finished - {plural(standings.length, 'player', 'players')}
        </p>
      </div>

      <div className="mt-8 grid gap-4 rounded-3xl bg-night p-5 text-white shadow-xl shadow-ink/10 sm:p-6 md:grid-cols-[3fr_2fr] md:gap-6">
        <div className="flex items-end justify-center pt-4 md:pt-8">
          <Podium standings={entries} />
        </div>
        <div className="flex min-h-0 flex-col">
          <h2 className="font-display text-xl font-semibold">Final standings</h2>
          <StandingsList entries={entries} className="mt-4 max-h-80 overflow-y-auto" />
        </div>
      </div>

      <div className="mx-auto mt-7 flex max-w-lg flex-col gap-3 sm:flex-row">
        {/* /#join focuses the room-code box on the home page */}
        <Link to="/#join" className={primaryButton}>
          Enter a different code
        </Link>
        <Link to="/" className={secondaryButton}>
          Back to home
        </Link>
      </div>
    </section>
  )
}
