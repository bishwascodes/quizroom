import { useNavigate } from 'react-router'
import { usePlayerSession } from '../context/playerSession'
import type { GameOverPhase } from '../types/game'
import type { Room } from '../types/room'
import { formatSeconds } from '../utils/format'
import LogoMark from './LogoMark'
import Podium from './Podium'
import StandingsList from './StandingsList'

interface GameOverScreenProps {
  room: Room
  phase: GameOverPhase
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="text-center">
      <p className="font-display text-3xl font-bold">{value}</p>
      <p className="text-xs text-white/80">{label}</p>
    </div>
  )
}

export default function GameOverScreen({ room, phase }: GameOverScreenProps) {
  const navigate = useNavigate()
  const { leaveRoom } = usePlayerSession()
  const { standings, stats } = phase
  const winner = standings[0]

  function backToHome() {
    // Navigate first: with no session, the play page would redirect to /join.
    navigate('/')
    leaveRoom()
  }

  return (
    <div className="flex min-h-svh flex-col bg-night text-white">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <LogoMark />
          <span className="truncate font-semibold">{room.title}</span>
          <span className="shrink-0 text-sm text-white/60">
            {stats.questionCount} of {room.questionCount} - finished
          </span>
        </div>
        <button
          type="button"
          onClick={backToHome}
          className="shrink-0 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
        >
          Back to home
        </button>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-4 px-4 pb-8 sm:px-6 lg:grid-cols-[3fr_2fr] lg:gap-6">
        <section className="flex flex-col rounded-3xl border border-white/10 bg-night-card px-5 py-8 sm:px-8">
          <p className="text-center text-xs font-semibold tracking-widest text-violet-300 uppercase">Game over</p>
          <h1 className="mt-2 text-center font-display text-4xl font-bold sm:text-5xl">
            {winner ? `${winner.nickname} wins!` : 'Game over'}
          </h1>
          <div className="mt-10 flex flex-1 items-end justify-center">
            <Podium standings={standings} />
          </div>
        </section>

        <div className="flex min-h-0 flex-col gap-4">
          <section aria-label="Your game" className="grid grid-cols-3 gap-2 rounded-3xl bg-brand px-4 py-5">
            <Stat value={`#${stats.rank}`} label={`of ${stats.playerCount} players`} />
            <Stat value={`${stats.correctCount}/${stats.questionCount}`} label="correct" />
            <Stat
              value={stats.averageAnswerMs === null ? '-' : formatSeconds(stats.averageAnswerMs)}
              label="avg answer"
            />
          </section>

          <section className="flex min-h-0 flex-1 flex-col rounded-3xl border border-white/10 bg-night-card p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold">Final standings</h2>
            <StandingsList entries={standings} className="mt-4 max-h-104 overflow-y-auto" />
          </section>
        </div>
      </main>
    </div>
  )
}
