import { useState } from 'react'
import { ApiError } from '../../api/client'
import { useGameAction } from '../../api/sessions'
import { answerShapes } from '../../data/answerShapes'
import { useSecondsLeft } from '../../hooks/useSecondsLeft'
import type { LiveStatus } from '../../hooks/useSessionUpdates'
import type { LeaderboardEntry } from '../../types/game'
import type { HostGame, HostSession } from '../../types/session'
import AnswerShapeTile from '../AnswerShapeTile'
import ConfirmDialog from '../ConfirmDialog'
import CountdownRing from '../CountdownRing'
import { CheckIcon } from '../icons'

interface HostGameScreenProps {
  session: HostSession
  game: HostGame
  live: LiveStatus
}

const rankBadges = ['bg-podium-gold text-ink', 'bg-podium-silver text-ink', 'bg-podium-bronze text-ink']

function PhaseTimer({ game }: { game: HostGame }) {
  const total = game.phase === 'get-ready' ? 3 : game.timeLimitSeconds
  const secondsLeft = useSecondsLeft(game.phaseEndsAt, total)

  if (game.phase === 'closed') {
    return (
      <span className="flex size-16 shrink-0 items-center justify-center rounded-full border-4 border-tile-green/60 sm:size-20">
        <CheckIcon className="size-8 text-tile-green" />
        <span className="sr-only">Question closed</span>
      </span>
    )
  }
  return (
    <>
      <CountdownRing
        size="sm"
        secondsLeft={secondsLeft}
        totalSeconds={total}
        numberClassName={game.phase === 'question' && secondsLeft <= 5 ? 'text-red-300' : 'text-white'}
      />
      <span className="sr-only">
        {game.phase === 'get-ready' ? `Question opens in ${secondsLeft} seconds` : `${secondsLeft} seconds left`}
      </span>
    </>
  )
}

function HostLeaderboard({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <ol className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
      {entries.map((entry) => (
        <li key={entry.playerId} className="flex items-center gap-3 rounded-xl bg-night-chip px-3 py-2.5">
          <span
            className={`flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
              rankBadges[entry.rank - 1] ?? 'bg-white/10 text-white'
            }`}
          >
            {entry.rank}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{entry.nickname}</span>
          <span className="text-sm font-semibold tabular-nums">{entry.score.toLocaleString()}</span>
        </li>
      ))}
    </ol>
  )
}

export default function HostGameScreen({ session, game, live }: HostGameScreenProps) {
  const next = useGameAction(session.code, 'next')
  const scoreboard = useGameAction(session.code, 'scoreboard')
  const finish = useGameAction(session.code, 'finish')
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const closed = game.phase === 'closed'
  const busy = next.isPending || finish.isPending
  const progress = (game.questionNumber / game.questionCount) * 100

  const onError = (e: Error) =>
    setError(e instanceof ApiError && e.status < 500 ? e.message : 'Something went wrong. Try again.')
  const run = (action: typeof next) => {
    setError(null)
    action.mutate(undefined, { onError })
  }

  const nextHint = !closed
    ? game.phase === 'get-ready'
      ? 'The question opens in a moment'
      : "Unlocks when time's up or everyone answers"
    : game.isLastQuestion
      ? 'That was the last question'
      : ''

  return (
    <div className="flex min-h-svh flex-col bg-night text-white">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-6">
        <p className="font-semibold">{session.title}</p>
        <span className="rounded-md bg-brand/30 px-2 py-0.5 font-mono text-xs font-semibold text-violet-200">
          {session.code}
        </span>
        {/* below lg the leaderboard sits under the answers */}
        <button
          type="button"
          onClick={() => document.getElementById('host-leaderboard')?.scrollIntoView({ behavior: 'smooth' })}
          className="rounded-lg border border-white/20 px-2.5 py-1 text-xs font-semibold text-white/80 hover:bg-white/10 lg:hidden"
        >
          Jump to leaderboard
        </button>
        <div className="ml-auto flex items-center gap-3 text-xs text-white/70">
          <span>
            Question {game.questionNumber} of {game.questionCount}
          </span>
          <span
            role="progressbar"
            aria-label="Quiz progress"
            aria-valuenow={game.questionNumber}
            aria-valuemin={1}
            aria-valuemax={game.questionCount}
            className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10 sm:w-44"
          >
            <span className="block h-full rounded-full bg-violet-400" style={{ width: `${progress}%` }} />
          </span>
        </div>
      </header>

      {(error || live !== 'live') && (
        <p
          role="alert"
          className={`mx-auto mb-2 w-full max-w-6xl px-4 text-sm sm:px-6 ${error ? 'text-red-300' : 'text-podium-gold'}`}
        >
          {error ??
            (live === 'offline'
              ? 'Live updates stopped. Reload the page to catch up.'
              : 'Connection lost. Reconnecting...')}
        </p>
      )}

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-4 px-4 pb-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4">
          <section
            aria-label={`Question ${game.questionNumber}`}
            className="flex items-center gap-4 rounded-3xl border border-white/10 bg-night-card p-4 sm:gap-6 sm:p-6"
          >
            <PhaseTimer key={`${game.questionNumber}-${game.phase}`} game={game} />
            <div className="min-w-0 flex-1">
              {game.phase === 'get-ready' && (
                <p className="text-xs font-semibold tracking-widest text-violet-300 uppercase">Get ready</p>
              )}
              <h1 className="font-display text-2xl leading-tight font-bold break-words sm:text-4xl">
                {game.question.text}
              </h1>
            </div>
            <p className="shrink-0 text-right" aria-live="polite">
              <span className="font-display text-3xl font-bold sm:text-4xl">
                {game.answeredCount}
                <span className="text-white/40">/{game.expectedCount}</span>
              </span>
              <span className="block text-xs text-white/60">answered</span>
            </p>
          </section>

          <ul className="grid flex-1 auto-rows-fr gap-3 sm:grid-cols-2">
            {game.question.options.map((option, i) => {
              const shape = answerShapes[i]
              const correct = i === game.question.correctIndex
              return (
                <li
                  key={i}
                  className={`flex min-h-24 items-center gap-3 rounded-2xl px-4 py-4 transition-opacity sm:min-h-36 sm:px-5 ${shape.colorClass} ${
                    closed && !correct ? 'opacity-35' : ''
                  } ${closed && correct ? 'ring-4 ring-white' : ''}`}
                >
                  <AnswerShapeTile
                    shape={shape.shape}
                    colorClass="bg-white/25"
                    className="size-10 shrink-0 rounded-xl"
                    iconClassName="size-4"
                  />
                  <span className="min-w-0 flex-1 text-lg font-bold break-words sm:text-xl">
                    {option}
                    {closed && correct && <span className="sr-only"> (correct answer)</span>}
                  </span>
                  {closed && correct && <CheckIcon className="size-6 shrink-0" />}
                  <span
                    className="flex min-w-8 shrink-0 items-center justify-center rounded-lg bg-black/25 px-2 py-1 font-display text-lg font-bold tabular-nums"
                    aria-label={`${game.answerCounts[i] ?? 0} answered ${option}`}
                  >
                    {game.answerCounts[i] ?? 0}
                  </span>
                </li>
              )
            })}
          </ul>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmEnd(true)}
              disabled={busy}
              className="rounded-xl border border-tile-red/50 px-4 py-2.5 text-sm font-semibold text-red-300 transition-colors hover:bg-tile-red/10 disabled:opacity-50"
            >
              End quiz early
            </button>
            <p id="next-hint" className="ml-auto text-xs text-white/50">
              {nextHint}
            </p>
            <button
              type="button"
              onClick={() => run(game.isLastQuestion ? finish : next)}
              disabled={!closed || busy}
              aria-describedby="next-hint"
              className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-brand/30 disabled:text-white/50"
            >
              {busy ? 'Working...' : game.isLastQuestion ? 'Finish quiz' : 'Next question'}
            </button>
          </div>
        </div>

        <section
          aria-labelledby="host-leaderboard"
          className="flex min-h-72 flex-col rounded-3xl border border-white/10 bg-night-card p-5 lg:max-h-[calc(100svh-7rem)]"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 id="host-leaderboard" className="font-display text-xl font-semibold">
              Leaderboard
            </h2>
            <span className="text-xs text-white/50">Host only</span>
          </div>
          <HostLeaderboard entries={game.leaderboard} />
          <button
            type="button"
            onClick={() => run(scoreboard)}
            disabled={!closed || game.scoreboardShown || scoreboard.isPending}
            className="mt-4 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {game.scoreboardShown ? "Scoreboard is on players' screens" : 'Show scoreboard to players'}
          </button>
          {!closed && <p className="mt-2 text-center text-xs text-white/50">Available once the question closes</p>}
        </section>
      </main>

      <ConfirmDialog
        open={confirmEnd}
        title="End the quiz now?"
        message={
          closed
            ? 'Everyone goes to the final results with the scores so far.'
            : "This question won't count. Everyone goes to the final results with the scores so far."
        }
        confirmLabel="End quiz"
        cancelLabel="Keep playing"
        onConfirm={() => {
          setConfirmEnd(false)
          run(finish)
        }}
        onCancel={() => setConfirmEnd(false)}
      />
    </div>
  )
}
