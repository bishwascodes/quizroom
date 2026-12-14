import { useEffect, useId, useState, type MouseEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, isNotFound } from '../api/client'
import { useCreateQuiz, useDeleteQuiz, useMyQuizzes, useQuiz, useUpdateQuiz } from '../api/host'
import { useCreateSession } from '../api/sessions'
import FlashBanner, { type Flash } from '../components/admin/FlashBanner'
import EditorCard from '../components/admin/editor/EditorCard'
import { inputBorder, inputClass } from '../components/admin/editor/editorStyles'
import GameSettingsCard, { type GameSettings } from '../components/admin/editor/GameSettingsCard'
import ImportQuestionsCard from '../components/admin/editor/ImportQuestionsCard'
import QuestionList from '../components/admin/editor/QuestionList'
import StartSessionCard from '../components/admin/editor/StartSessionCard'
import ConfirmDialog from '../components/ConfirmDialog'
import { LockIcon, TrashIcon } from '../components/icons'
import type { LiveSession, QuizDetail, SaveQuizRequest } from '../types/host'

// Keep in sync with the server's limit.
const MAX_TITLE = 80

const TOPICS = ['Geography', 'Science', 'History', 'Movies', 'Programming', 'Music', 'Sports', 'General knowledge']

const emptyQuiz: SaveQuizRequest = {
  title: '',
  category: '',
  secondsPerQuestion: 20,
  pacing: 'timed',
  isRandomized: false,
  questions: [],
}

function toDraft(quiz: QuizDetail): SaveQuizRequest {
  const { title, category, secondsPerQuestion, pacing, isRandomized, questions } = quiz
  return { title, category, secondsPerQuestion, pacing, isRandomized, questions }
}

function sameQuiz(a: SaveQuizRequest, b: SaveQuizRequest): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

function useWarnBeforeUnload(active: boolean) {
  useEffect(() => {
    if (!active) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])
}

function PageMessage({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 text-sm text-muted sm:px-6">{children}</main>
}

export default function QuizEditorPage() {
  const { id } = useParams()
  if (id === undefined) return <QuizEditor key="new" quizId={null} initial={emptyQuiz} liveSession={null} />
  return <EditExistingQuiz key={id} id={Number(id)} />
}

function EditExistingQuiz({ id }: { id: number }) {
  const valid = Number.isInteger(id) && id > 0
  const quiz = useQuiz(valid ? id : 0)

  if (!valid || isNotFound(quiz.error)) {
    return (
      <PageMessage>
        <p role="alert">
          That quiz doesn't exist, or it was deleted.{' '}
          <Link to="/admin" className="font-semibold text-brand hover:text-brand-dark">
            Back to My quizzes
          </Link>
        </p>
      </PageMessage>
    )
  }
  if (quiz.isPending) return <PageMessage>Loading quiz...</PageMessage>
  if (quiz.isError) {
    return (
      <PageMessage>
        <p role="alert">
          Couldn't load this quiz.{' '}
          <button type="button" onClick={() => quiz.refetch()} className="font-semibold text-brand hover:text-brand-dark">
            Try again
          </button>
        </p>
      </PageMessage>
    )
  }
  return <QuizEditor quizId={id} initial={toDraft(quiz.data)} liveSession={quiz.data.liveSession} />
}

interface QuizEditorProps {
  quizId: number | null // null for a new quiz
  initial: SaveQuizRequest
  liveSession: LiveSession | null
}

function QuizEditor({ quizId, initial, liveSession }: QuizEditorProps) {
  const isNew = quizId === null
  const locked = liveSession !== null
  const navigate = useNavigate()
  const myQuizzes = useMyQuizzes()
  const createQuiz = useCreateQuiz()
  const updateQuiz = useUpdateQuiz(quizId ?? 0)
  const deleteQuiz = useDeleteQuiz()
  const createSession = useCreateSession()

  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(initial)
  // Don't nag about empty fields until the first save attempt.
  const [triedSaving, setTriedSaving] = useState(false)
  const [serverTitleError, setServerTitleError] = useState<string | null>(null)
  const [flash, setFlash] = useState<Flash | null>(null)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const titleId = useId()
  const titleErrorId = useId()
  const topicId = useId()
  const topicErrorId = useId()

  const dirty = !sameQuiz(draft, saved)
  const saving = createQuiz.isPending || updateQuiz.isPending
  useWarnBeforeUnload(dirty && !locked)

  // Instant feedback only; the server checks again.
  const title = draft.title.trim()
  const clash = myQuizzes.data?.find((q) => q.id !== quizId && q.title.trim().toLowerCase() === title.toLowerCase())
  const titleError =
    serverTitleError ??
    (clash
      ? `You already have a quiz called "${clash.title}".`
      : triedSaving && title === ''
        ? 'Give your quiz a name.'
        : null)
  const topicError = triedSaving && draft.category === '' ? 'Pick a topic.' : null
  const questionsError = triedSaving && draft.questions.length === 0 ? 'Add at least one question.' : null

  const topics = draft.category && !TOPICS.includes(draft.category) ? [...TOPICS, draft.category] : TOPICS

  function change(update: Partial<SaveQuizRequest>) {
    setDraft((current) => ({ ...current, ...update }))
  }

  function handleSave() {
    setTriedSaving(true)
    if (title === '' || clash || draft.category === '' || draft.questions.length === 0) {
      setFlash({ tone: 'error', message: 'Fix the highlighted fields, then save again.' })
      return
    }
    const request = { ...draft, title }
    const onError = (error: Error) => {
      if (error instanceof ApiError && error.field === 'title') {
        setServerTitleError(error.message)
        setFlash(null)
      } else {
        setFlash({
          tone: 'error',
          message: error instanceof ApiError && error.status < 500 ? error.message : "Couldn't save the quiz. Try again.",
        })
      }
    }

    if (isNew) {
      createQuiz.mutate(request, {
        onSuccess: (created) =>
          navigate('/admin', { state: { flash: { tone: 'success', message: `"${created.title}" was created.` } } }),
        onError,
      })
    } else {
      updateQuiz.mutate(request, {
        onSuccess: (updated) => {
          const next = toDraft(updated)
          setSaved(next)
          setDraft(next)
          setTriedSaving(false)
          setFlash({ tone: 'success', message: 'Changes saved.' })
        },
        onError,
      })
    }
  }

  function handleStartSession() {
    if (quizId === null || dirty) return
    createSession.mutate(quizId, {
      onSuccess: (session) => navigate(`/host/${session.code}`),
      onError: (error) =>
        setFlash({
          tone: 'error',
          message: error instanceof ApiError && error.status < 500 ? error.message : "Couldn't open a session. Try again.",
        }),
    })
  }

  function handleBack(event: MouseEvent<HTMLAnchorElement>) {
    if (!dirty || locked) return
    event.preventDefault()
    setConfirmLeave(true)
  }

  function handleDelete() {
    setConfirmDelete(false)
    if (quizId === null) return
    deleteQuiz.mutate(
      { id: quizId, title: saved.title },
      {
        onSuccess: () =>
          navigate('/admin', {
            state: { flash: { tone: 'success', message: `"${saved.title}" was deleted. Its past games stay below.` } },
          }),
        onError: (error) =>
          setFlash({
            tone: 'error',
            message: error instanceof ApiError && error.status < 500 ? error.message : "Couldn't delete the quiz. Try again.",
          }),
      },
    )
  }

  const settings: GameSettings = {
    secondsPerQuestion: draft.secondsPerQuestion,
    pacing: draft.pacing,
    isRandomized: draft.isRandomized,
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      <Link to="/admin" onClick={handleBack} className="text-sm font-semibold text-muted hover:text-ink">
        Back to My quizzes
      </Link>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold break-words text-ink sm:text-4xl">
            {isNew ? 'New quiz' : saved.title}
          </h1>
          {!isNew && !locked && (
            <p className="mt-1 text-sm text-muted" aria-live="polite">
              {dirty ? 'Unsaved changes' : 'All changes saved'}
            </p>
          )}
        </div>
        {!locked && (
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || (!isNew && !dirty)}
            className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Saving...' : isNew ? 'Create quiz' : 'Save changes'}
          </button>
        )}
      </div>

      {liveSession && (
        <div
          role="status"
          className="mt-6 flex items-start gap-3 rounded-xl border border-tile-amber/30 bg-tile-amber/10 px-4 py-3 text-sm text-ink"
        >
          <LockIcon className="mt-0.5 size-4 shrink-0 text-tile-amber" />
          <p>
            This quiz is live in room <span className="font-mono font-semibold">{liveSession.code}</span>. Editing is
            locked until the session ends.
          </p>
        </div>
      )}

      {flash && (
        <div className="mt-6">
          <FlashBanner flash={flash} onDismiss={() => setFlash(null)} />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <EditorCard title="Quiz details">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
              <div>
                <label htmlFor={titleId} className="text-sm font-semibold text-ink">
                  Quiz name
                </label>
                <input
                  id={titleId}
                  value={draft.title}
                  onChange={(event) => {
                    change({ title: event.target.value })
                    setServerTitleError(null)
                  }}
                  disabled={locked}
                  maxLength={MAX_TITLE}
                  placeholder="e.g. World Capitals"
                  aria-invalid={titleError !== null}
                  aria-describedby={titleError ? titleErrorId : undefined}
                  className={`${inputClass} ${inputBorder(titleError !== null)} mt-1.5`}
                />
                {titleError && (
                  <p id={titleErrorId} className="mt-1.5 text-sm text-tile-red">
                    {titleError}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor={topicId} className="text-sm font-semibold text-ink">
                  Topic
                </label>
                <select
                  id={topicId}
                  value={draft.category}
                  onChange={(event) => change({ category: event.target.value })}
                  disabled={locked}
                  aria-invalid={topicError !== null}
                  aria-describedby={topicError ? topicErrorId : undefined}
                  className={`${inputClass} ${inputBorder(topicError !== null)} mt-1.5 ${draft.category ? '' : 'text-gray-400'}`}
                >
                  <option value="" disabled>
                    Pick a topic
                  </option>
                  {topics.map((topic) => (
                    <option key={topic} value={topic} className="text-ink">
                      {topic}
                    </option>
                  ))}
                </select>
                {topicError && (
                  <p id={topicErrorId} className="mt-1.5 text-sm text-tile-red">
                    {topicError}
                  </p>
                )}
              </div>
            </div>
          </EditorCard>

          {!locked && (
            <ImportQuestionsCard
              existingCount={draft.questions.length}
              disabled={locked}
              onImport={(questions) => change({ questions: [...draft.questions, ...questions] })}
            />
          )}

          <div>
            <QuestionList
              questions={draft.questions}
              disabled={locked}
              onChange={(questions) => change({ questions })}
            />
            {questionsError && (
              <p role="alert" className="mt-2 text-sm text-tile-red">
                {questionsError}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <GameSettingsCard settings={settings} disabled={locked} onChange={change} />

          {!isNew && !locked && (
            <StartSessionCard
              questionCount={saved.questions.length}
              onStart={handleStartSession}
              blockedReason={
                dirty ? 'Save your changes first.' : createSession.isPending ? 'Opening the lobby...' : undefined
              }
            />
          )}

          {!isNew && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              disabled={locked || deleteQuiz.isPending}
              title={locked ? "Can't delete while a session is live" : undefined}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-tile-red/30 bg-white px-4 py-2.5 text-sm font-semibold text-tile-red transition-colors hover:bg-tile-red/5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <TrashIcon className="size-4" />
              {deleteQuiz.isPending ? 'Deleting...' : 'Delete quiz'}
            </button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmLeave}
        tone="light"
        title="Leave without saving?"
        message="Your changes to this quiz will be lost."
        confirmLabel="Leave"
        cancelLabel="Stay"
        onConfirm={() => {
          setConfirmLeave(false)
          navigate('/admin')
        }}
        onCancel={() => setConfirmLeave(false)}
      />
      {!isNew && (
        <ConfirmDialog
          open={confirmDelete}
          tone="light"
          title={`Delete "${saved.title}"?`}
          message="It will be removed from your quizzes. Results of games you've already played stay in Completed games."
          confirmLabel="Delete quiz"
          cancelLabel="Cancel"
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </main>
  )
}
