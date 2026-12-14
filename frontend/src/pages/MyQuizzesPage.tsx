import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { useCompletedGames, useDeleteQuiz, useMyQuizzes } from '../api/host'
import { useCreateSession } from '../api/sessions'
import CompletedGamesTable from '../components/admin/CompletedGamesTable'
import FlashBanner, { type Flash } from '../components/admin/FlashBanner'
import QuizCard from '../components/admin/QuizCard'
import { EmptyBox, ErrorBox } from '../components/admin/StatusBoxes'
import ConfirmDialog from '../components/ConfirmDialog'
import { PlusIcon, SearchIcon } from '../components/icons'
import type { HostQuiz } from '../types/host'
import { plural } from '../utils/format'

const ALL_TOPICS = 'All topics'

// Other pages send a message here via navigate state: { flash: { tone, message } }.
function useFlash() {
  const location = useLocation()
  const navigate = useNavigate()
  const fromNavigation = (location.state as { flash?: Flash } | null)?.flash ?? null
  const [flash, setFlash] = useState<Flash | null>(fromNavigation)

  // Clear it so a refresh doesn't show the message again.
  useEffect(() => {
    if (fromNavigation) navigate('.', { replace: true, state: null })
  }, [fromNavigation, navigate])

  return [flash, setFlash] as const
}

export default function MyQuizzesPage() {
  const quizzes = useMyQuizzes()
  const games = useCompletedGames()
  const deleteQuiz = useDeleteQuiz()
  const createSession = useCreateSession()
  const navigate = useNavigate()
  const [flash, setFlash] = useFlash()
  const [topic, setTopic] = useState(ALL_TOPICS)
  const [search, setSearch] = useState('')
  const [pendingDelete, setPendingDelete] = useState<HostQuiz | null>(null)

  const allQuizzes = quizzes.data ?? []
  const topics = [ALL_TOPICS, ...new Set(allQuizzes.map((q) => q.category))].sort((a, b) =>
    a === ALL_TOPICS ? -1 : b === ALL_TOPICS ? 1 : a.localeCompare(b),
  )
  const query = search.trim().toLowerCase()
  const visibleQuizzes = allQuizzes.filter(
    (q) => (topic === ALL_TOPICS || q.category === topic) && q.title.toLowerCase().includes(query),
  )
  const liveCount = allQuizzes.filter((q) => q.liveSession).length

  function hostQuiz(quiz: HostQuiz) {
    createSession.mutate(quiz.id, {
      onSuccess: (session) => navigate(`/host/${session.code}`),
      onError: (error) =>
        setFlash({
          tone: 'error',
          message:
            error instanceof ApiError && error.status < 500 ? error.message : `Couldn't open a session for "${quiz.title}". Try again.`,
        }),
    })
  }

  function confirmDelete() {
    const quiz = pendingDelete
    setPendingDelete(null)
    if (!quiz) return
    deleteQuiz.mutate(quiz, {
      onSuccess: () => setFlash({ tone: 'success', message: `"${quiz.title}" was deleted. Its past games stay below.` }),
      onError: (error) =>
        setFlash({
          tone: 'error',
          message:
            error instanceof ApiError && error.status < 500
              ? error.message
              : `Couldn't delete "${quiz.title}". Try again.`,
        }),
    })
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      {flash && (
        <div className="mb-6">
          <FlashBanner flash={flash} onDismiss={() => setFlash(null)} />
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-ink">My quizzes</h1>
          {quizzes.data && (
            <p className="mt-1 text-sm text-muted">
              {plural(allQuizzes.length, 'quiz', 'quizzes')} - {plural(liveCount, 'live session', 'live sessions')}
            </p>
          )}
        </div>
        <Link
          to="/admin/quizzes/new"
          className="flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          <PlusIcon className="size-4" />
          New quiz
        </Link>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-2">
          {topics.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={topic === t}
              onClick={() => setTopic(t)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                topic === t
                  ? 'border-ink bg-ink text-white'
                  : 'border-gray-200 bg-white text-muted hover:border-ink hover:text-ink'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="relative block sm:w-64">
          <span className="sr-only">Search quizzes</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search quizzes"
            className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-ink placeholder:text-gray-400 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
          />
        </label>
      </div>

      <section aria-label="Quizzes" className="mt-6">
        {quizzes.isPending ? (
          <p role="status" className="text-sm text-muted">
            Loading your quizzes...
          </p>
        ) : quizzes.isError ? (
          <ErrorBox message="Couldn't load your quizzes." onRetry={() => quizzes.refetch()} />
        ) : allQuizzes.length === 0 ? (
          <EmptyBox>No quizzes yet. Click New quiz to make your first one.</EmptyBox>
        ) : visibleQuizzes.length === 0 ? (
          <EmptyBox>No quizzes match your filters.</EmptyBox>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleQuizzes.map((quiz) => (
              <QuizCard
                key={quiz.id}
                quiz={quiz}
                onDelete={setPendingDelete}
                onHost={hostQuiz}
                hosting={createSession.isPending && createSession.variables === quiz.id}
              />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="completed-games" className="mt-10">
        <h2 id="completed-games" className="font-display text-xl font-semibold text-ink">
          Completed games
        </h2>
        <div className="mt-3">
          {games.isPending ? (
            <p role="status" className="text-sm text-muted">
              Loading games...
            </p>
          ) : games.isError ? (
            <ErrorBox message="Couldn't load your completed games." onRetry={() => games.refetch()} />
          ) : games.data.length === 0 ? (
            <EmptyBox>No finished games yet. They'll show up here after you host one.</EmptyBox>
          ) : (
            <CompletedGamesTable games={games.data} />
          )}
        </div>
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        tone="light"
        title={`Delete "${pendingDelete?.title ?? ''}"?`}
        message="It will be removed from your quizzes. Results of games you've already played stay in Completed games."
        confirmLabel="Delete quiz"
        cancelLabel="Cancel"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </main>
  )
}
