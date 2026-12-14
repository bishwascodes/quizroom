import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, isNotFound } from '../api/client'
import { useEndSession, useHostSession, useStartSession } from '../api/sessions'
import RequireHost from '../components/admin/RequireHost'
import ConfirmDialog from '../components/ConfirmDialog'
import HostFinalScreen from '../components/host/HostFinalScreen'
import HostGameScreen from '../components/host/HostGameScreen'
import HostPlayersPanel from '../components/host/HostPlayersPanel'
import JoinCodePanel from '../components/host/JoinCodePanel'
import { PlayIcon } from '../components/icons'
import LogoMark from '../components/LogoMark'
import { useSessionUpdates } from '../hooks/useSessionUpdates'
import type { HostSession } from '../types/session'
import { plural } from '../utils/format'
import { describeSettings } from '../utils/quizSettings'

export default function HostSessionPage() {
  const { code = '' } = useParams()
  return <RequireHost tone="dark">{() => <HostSessionScreen key={code} code={code.toUpperCase()} />}</RequireHost>
}

function DarkMessage({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-3 bg-night px-4 text-center text-sm text-white/70">
      {children}
      <Link to="/admin" className="font-semibold text-violet-300 hover:text-white">
        Back to My quizzes
      </Link>
    </main>
  )
}

function endedMessage(session: HostSession | undefined): string {
  if (!session) return 'The session ended.'
  return session.status === 'lobby'
    ? `The lobby for "${session.title}" was closed.`
    : `"${session.title}" ended. It's in Completed games.`
}

function HostSessionScreen({ code }: { code: string }) {
  const navigate = useNavigate()
  const session = useHostSession(code)
  const start = useStartSession(code)
  const end = useEndSession(code)
  const [confirm, setConfirm] = useState<'start' | 'end' | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Fires however the session ends, even from another tab.
  const data = session.data
  const goToDashboard = () =>
    navigate('/admin', { replace: true, state: { flash: { tone: 'success', message: endedMessage(data) } } })
  const live = useSessionUpdates(code, goToDashboard)

  if (isNotFound(session.error)) {
    return (
      <DarkMessage>
        <p role="alert">There's no session with the code {code} among yours. It may have been closed.</p>
      </DarkMessage>
    )
  }
  if (session.isPending) {
    return (
      <DarkMessage>
        <p role="status">Loading session...</p>
      </DarkMessage>
    )
  }
  if (session.isError) {
    return (
      <DarkMessage>
        <p role="alert">
          Couldn't load this session.{' '}
          <button type="button" onClick={() => session.refetch()} className="font-semibold underline">
            Try again
          </button>
        </p>
      </DarkMessage>
    )
  }

  const s = session.data
  if (s.status === 'finished') {
    if (s.finalStandings) return <HostFinalScreen session={s} standings={s.finalStandings} />
    return (
      <DarkMessage>
        <p>"{s.title}" ({s.code}) has ended.</p>
      </DarkMessage>
    )
  }
  if (s.game) return <HostGameScreen session={s} game={s.game} live={live} />

  const inLobby = s.status === 'lobby'
  const canStart = inLobby && s.players.length > 0 && !start.isPending

  function showError(e: Error, fallback: string) {
    setError(e instanceof ApiError && e.status < 500 ? e.message : fallback)
  }

  function handleConfirm() {
    const action = confirm
    setConfirm(null)
    setError(null)
    if (action === 'start') {
      start.mutate(undefined, { onError: (e) => showError(e, "Couldn't start the quiz. Try again.") })
    } else if (action === 'end') {
      end.mutate(undefined, {
        onSuccess: goToDashboard,
        onError: (e) => showError(e, "Couldn't end the session. Try again."),
      })
    }
  }

  return (
    <div className="flex min-h-svh flex-col bg-night text-white">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-4 sm:px-6">
        <Link to="/admin" aria-label="My quizzes" title="My quizzes (the session keeps running)">
          <LogoMark />
        </Link>
        <p className="text-sm text-white/60">
          Hosting <span className="font-semibold text-white">{s.title}</span>
        </p>
        <span className="rounded-full bg-brand/30 px-2.5 py-0.5 text-xs font-semibold text-violet-200">
          {describeSettings(s, { short: true })}
        </span>
        <button
          type="button"
          onClick={() => setConfirm('end')}
          disabled={end.isPending}
          className="ml-auto rounded-lg border border-white/20 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-60"
        >
          {end.isPending ? 'Ending...' : 'End session'}
        </button>
      </header>

      {error && (
        <p role="alert" className="mx-auto mb-2 w-full max-w-6xl px-4 text-sm text-red-300 sm:px-6">
          {error}
        </p>
      )}

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-4 px-4 pb-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
        {inLobby ? (
          <JoinCodePanel code={s.code} />
        ) : (
          // In progress in the db but no game running: the server restarted and lost it.
          <section
            aria-label="Game"
            className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-night-card px-6 py-16 text-center"
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-podium-gold">
              <span className="size-2 rounded-full bg-podium-gold" aria-hidden="true" />
              Interrupted at question {s.currentQuestion ?? 1} of {s.questionCount} -{' '}
              <span className="font-mono">{s.code}</span>
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">This game was interrupted</h1>
            <p className="mt-4 max-w-md text-sm text-white/60">
              The server restarted, so the game in progress was lost and players can't continue. End the session to close
              it, then host the quiz again.
            </p>
          </section>
        )}

        <div className="flex flex-col gap-3">
          <HostPlayersPanel
            title={inLobby ? 'Lobby' : 'Players'}
            players={s.players}
            live={live}
            idleMessage={inLobby ? 'Waiting for more players...' : 'Joining is closed.'}
          />
          {inLobby && (
            <>
              <button
                type="button"
                onClick={() => setConfirm('start')}
                disabled={!canStart}
                aria-describedby="start-hint"
                className="flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 font-semibold text-ink transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <PlayIcon className="size-3.5" />
                {start.isPending ? 'Starting...' : 'Start quiz'}
              </button>
              <p id="start-hint" className="text-center text-xs text-white/50">
                {s.players.length === 0
                  ? 'Start unlocks once at least one player joins.'
                  : `${plural(s.players.length, 'player is', 'players are')} ready.`}
              </p>
            </>
          )}
        </div>
      </main>

      <ConfirmDialog
        open={confirm === 'start'}
        intent="primary"
        title="Start the quiz?"
        message={`Joining closes now, with ${plural(s.players.length, 'player', 'players')} in the lobby.`}
        confirmLabel="Start quiz"
        cancelLabel="Not yet"
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'end'}
        title={inLobby ? 'Close this lobby?' : 'End this interrupted game?'}
        message={
          inLobby
            ? `Room code ${s.code} stops working and nothing is saved.`
            : 'It moves to Completed games, without scores.'
        }
        confirmLabel="End session"
        cancelLabel="Keep going"
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  )
}
