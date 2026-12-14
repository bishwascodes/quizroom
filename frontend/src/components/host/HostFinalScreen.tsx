import { Link, useLocation } from 'react-router'
import type { LeaderboardEntry } from '../../types/game'
import type { HostSession } from '../../types/session'
import LogoMark from '../LogoMark'
import Podium from '../Podium'
import StandingsList from '../StandingsList'
import QuestionBreakdown from './QuestionBreakdown'

interface HostFinalScreenProps {
  session: HostSession
  standings: LeaderboardEntry[]
}

// Only known pages, so state from elsewhere can't send "Back" to an arbitrary path.
const backTargets: Record<string, string> = {
  '/admin': 'Back to My quizzes',
  '/admin/results': 'Back to Results',
}

function useBackLink(): { to: string; label: string } {
  const backTo = (useLocation().state as { backTo?: unknown } | null)?.backTo
  return typeof backTo === 'string' && backTo in backTargets
    ? { to: backTo, label: backTargets[backTo] }
    : { to: '/admin', label: backTargets['/admin'] }
}

export default function HostFinalScreen({ session, standings }: HostFinalScreenProps) {
  const winner = standings[0]
  const back = useBackLink()

  return (
    <div className="flex min-h-svh flex-col bg-night text-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <LogoMark />
          <span className="truncate font-semibold">{session.title}</span>
          <span className="shrink-0 font-mono text-xs text-white/60">{session.code} - finished</span>
        </div>
        <Link
          to={back.to}
          className="shrink-0 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
        >
          {back.label}
        </Link>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-4 px-4 pb-8 sm:px-6 lg:grid-cols-[3fr_2fr] lg:gap-6">
        <section className="flex flex-col rounded-3xl border border-white/10 bg-night-card px-5 py-8 sm:px-8">
          <p className="text-center text-xs font-semibold tracking-widest text-violet-300 uppercase">Final results</p>
          <h1 className="mt-2 text-center font-display text-4xl font-bold sm:text-5xl">
            {winner ? `${winner.nickname} wins!` : 'Quiz finished'}
          </h1>
          <div className="mt-10 flex flex-1 items-end justify-center">
            <Podium standings={standings} />
          </div>
        </section>

        <section className="flex min-h-0 flex-col rounded-3xl border border-white/10 bg-night-card p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold">Final standings</h2>
          <StandingsList entries={standings} className="mt-4 max-h-104 overflow-y-auto" />
          <p className="mt-auto pt-6 text-xs text-white/50">Saved to Completed games on My quizzes.</p>
        </section>

        {/* null for games played before answers were stored */}
        {session.questionBreakdown && (
          <section
            aria-labelledby="question-breakdown"
            className="rounded-3xl border border-white/10 bg-night-card p-5 sm:p-6 lg:col-span-2"
          >
            <h2 id="question-breakdown" className="font-display text-xl font-semibold">
              Question breakdown
            </h2>
            <p className="mt-1 text-xs text-white/60">
              {session.questionBreakdown.length < session.questionCount
                ? `The quiz ended early: ${session.questionBreakdown.length} of ${session.questionCount} questions were played.`
                : 'Bars show how many players picked each answer.'}
            </p>
            <div className="mt-4">
              <QuestionBreakdown questions={session.questionBreakdown} playerCount={standings.length} />
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
