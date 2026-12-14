import { Link } from 'react-router'
import type { HostQuiz } from '../../types/host'
import { formatShortDate, plural } from '../../utils/format'
import { describeSettings } from '../../utils/quizSettings'
import { PlayIcon, TrashIcon } from '../icons'
import CategoryBadge from './CategoryBadge'
import ComingSoonButton from './ComingSoonButton'

interface QuizCardProps {
  quiz: HostQuiz
  onDelete: (quiz: HostQuiz) => void
  onHost: (quiz: HostQuiz) => void
  hosting: boolean
}

function statusLine(quiz: HostQuiz): string {
  const live = quiz.liveSession
  if (live) {
    const where = live.status === 'lobby' ? 'in lobby' : 'in game'
    return `Live now - ${plural(live.playerCount, 'player', 'players')} ${where}`
  }
  return quiz.lastPlayedAt ? `Last played ${formatShortDate(quiz.lastPlayedAt)}` : 'Never played'
}

const secondaryButton =
  'rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand'

export default function QuizCard({ quiz, onDelete, onHost, hosting }: QuizCardProps) {
  const live = quiz.liveSession

  return (
    <article
      aria-labelledby={`quiz-${quiz.id}-title`}
      className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm shadow-ink/5"
    >
      <div className="flex items-center justify-between gap-2">
        <CategoryBadge category={quiz.category} />
        {live && (
          <span className="flex items-center gap-1.5 rounded-full bg-tile-red/10 px-2 py-0.5 text-xs font-semibold text-tile-red">
            <span className="size-1.5 animate-pulse rounded-full bg-tile-red" aria-hidden="true" />
            LIVE - <span className="font-mono">{live.code}</span>
          </span>
        )}
      </div>

      <h3 id={`quiz-${quiz.id}-title`} className="mt-3 font-display text-lg font-semibold text-ink">
        {quiz.title}
      </h3>
      <p className="mt-1 text-xs text-muted">{describeSettings(quiz)}</p>
      <p className="mt-3 text-xs text-muted">{statusLine(quiz)}</p>

      <div className="mt-4 flex items-center gap-2 pt-1">
        {live ? (
          <>
            <Link
              to={`/host/${live.code}`}
              className="flex-1 rounded-xl bg-ink px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-ink/90"
            >
              Resume session
            </Link>
            {/* editing now would change the game under the players */}
            <ComingSoonButton className={secondaryButton} reason="Can't edit while a session is live">
              Edit
            </ComingSoonButton>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onHost(quiz)}
              disabled={hosting}
              aria-label={`Host ${quiz.title}`}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
            >
              <PlayIcon className="size-3" />
              {hosting ? 'Opening...' : 'Host'}
            </button>
            <Link to={`/admin/quizzes/${quiz.id}/edit`} className={secondaryButton} aria-label={`Edit ${quiz.title}`}>
              Edit
            </Link>
            <button
              type="button"
              onClick={() => onDelete(quiz)}
              aria-label={`Delete ${quiz.title}`}
              title="Delete quiz"
              className="rounded-xl border border-gray-200 bg-white p-2.5 text-tile-red transition-colors hover:border-tile-red hover:bg-tile-red/5"
            >
              <TrashIcon className="size-4" />
            </button>
          </>
        )}
      </div>
    </article>
  )
}
