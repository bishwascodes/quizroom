import { answerShapes } from '../../data/answerShapes'
import type { QuestionSummary } from '../../types/session'
import { formatSeconds } from '../../utils/format'
import { CheckIcon } from '../icons'

interface QuestionBreakdownProps {
  questions: QuestionSummary[]
  playerCount: number
}

export default function QuestionBreakdown({ questions, playerCount }: QuestionBreakdownProps) {
  return (
    <ol className="flex flex-col gap-3">
      {questions.map((q) => {
        const percentCorrect = playerCount === 0 ? 0 : Math.round((q.correctCount / playerCount) * 100)
        return (
          <li key={q.number} className="rounded-2xl bg-night-chip p-4">
            <div className="flex flex-wrap items-start gap-x-4 gap-y-1">
              <p className="min-w-0 flex-1 font-semibold break-words">
                <span className="mr-2 font-mono text-xs text-violet-300">Q{q.number}</span>
                {q.text}
              </p>
              <p className="text-xs whitespace-nowrap text-white/70">
                <span className="font-semibold text-white">{percentCorrect}%</span> correct -{' '}
                {q.answeredCount}/{playerCount} answered -{' '}
                {q.averageResponseMs === null ? 'no answers' : `avg ${formatSeconds(q.averageResponseMs)}`}
              </p>
            </div>

            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.options.map((option, i) => {
                const correct = i === q.correctIndex
                const count = q.answerCounts[i] ?? 0
                const share = q.answeredCount === 0 ? 0 : (count / q.answeredCount) * 100
                return (
                  <li
                    key={i}
                    className={`relative overflow-hidden rounded-lg border px-3 py-2 text-sm ${
                      correct ? 'border-tile-green/70' : 'border-white/10'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 opacity-30 ${answerShapes[i].colorClass}`}
                      style={{ width: `${share}%` }}
                    />
                    <span className="relative flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate">{option}</span>
                      {correct && (
                        <>
                          <CheckIcon className="size-4 shrink-0 text-tile-green" />
                          <span className="sr-only">(correct answer)</span>
                        </>
                      )}
                      <span className="font-semibold tabular-nums">
                        {count}
                        <span className="sr-only"> picked this</span>
                      </span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </li>
        )
      })}
    </ol>
  )
}
