import { useState } from 'react'
import { answerShapes } from '../../../data/answerShapes'
import type { QuizQuestion } from '../../../types/host'
import { QUESTION_LIMITS } from '../../../utils/parseQuestions'
import ConfirmDialog from '../../ConfirmDialog'
import { CheckIcon, PencilIcon, PlusIcon, XIcon } from '../../icons'
import EditorCard from './EditorCard'
import QuestionForm from './QuestionForm'

interface QuestionListProps {
  questions: QuizQuestion[]
  disabled: boolean
  onChange: (questions: QuizQuestion[]) => void
}

type Editing = number | 'new' | null

export default function QuestionList({ questions, disabled, onChange }: QuestionListProps) {
  const [confirmClear, setConfirmClear] = useState(false)
  const [editing, setEditing] = useState<Editing>(null)

  const locked = disabled || editing !== null
  const full = questions.length >= QUESTION_LIMITS.maxQuestions

  function setCorrect(questionIndex: number, answerIndex: number) {
    onChange(questions.map((q, i) => (i === questionIndex ? { ...q, correctIndex: answerIndex } : q)))
  }

  function remove(questionIndex: number) {
    onChange(questions.filter((_, i) => i !== questionIndex))
  }

  function save(question: QuizQuestion) {
    if (editing === 'new') onChange([...questions, question])
    else if (editing !== null) onChange(questions.map((q, i) => (i === editing ? question : q)))
    setEditing(null)
  }

  return (
    <EditorCard
      title={`Questions (${questions.length})`}
      action={
        questions.length > 0 &&
        !locked && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="rounded-lg px-2 py-1 text-sm font-semibold text-tile-red hover:bg-tile-red/5"
          >
            Remove all
          </button>
        )
      }
    >
      {questions.length === 0 && editing !== 'new' ? (
        <p className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-muted">
          No questions yet. Paste some into Import questions, or add one below.
        </p>
      ) : (
        <>
          {!locked && questions.length > 0 && (
            <p className="mb-3 text-xs text-muted">Click an answer to make it the correct one.</p>
          )}
          <ol className="space-y-3">
            {questions.map((question, qi) =>
              editing === qi ? (
                <li key={`edit-${qi}`}>
                  <QuestionForm question={question} number={qi + 1} onSave={save} onCancel={() => setEditing(null)} />
                </li>
              ) : (
                // text + index is stable enough: the list only changes by whole questions
                <li key={`${qi}-${question.text}`} className="rounded-xl border border-gray-200 p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-xs font-semibold text-muted">{qi + 1}.</span>
                    <p className="flex-1 text-sm font-semibold break-words text-ink">{question.text}</p>
                    {!locked && (
                      <div className="-m-1 flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => setEditing(qi)}
                          aria-label={`Edit question ${qi + 1}`}
                          title="Edit question"
                          className="rounded-md p-1 text-muted hover:bg-brand/5 hover:text-brand"
                        >
                          <PencilIcon className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(qi)}
                          aria-label={`Remove question ${qi + 1}`}
                          title="Remove question"
                          className="rounded-md p-1 text-muted hover:bg-tile-red/5 hover:text-tile-red"
                        >
                          <XIcon className="size-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {question.options.map((option, ai) => {
                      const correct = ai === question.correctIndex
                      return (
                        <button
                          key={ai}
                          type="button"
                          onClick={() => setCorrect(qi, ai)}
                          disabled={locked}
                          aria-pressed={correct}
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed ${
                            correct
                              ? 'border-tile-green bg-tile-green/10 font-semibold text-tile-green'
                              : 'border-gray-200 text-ink enabled:hover:border-gray-400'
                          }`}
                        >
                          <span
                            className={`size-2.5 shrink-0 rounded-full ${answerShapes[ai].colorClass}`}
                            aria-hidden="true"
                          />
                          <span className="flex-1 break-words">{option}</span>
                          {correct && (
                            <>
                              <CheckIcon className="size-4 shrink-0" />
                              <span className="sr-only">(correct answer)</span>
                            </>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </li>
              ),
            )}
            {editing === 'new' && (
              <li>
                <QuestionForm
                  question={null}
                  number={questions.length + 1}
                  onSave={save}
                  onCancel={() => setEditing(null)}
                />
              </li>
            )}
          </ol>
        </>
      )}

      {!locked && (
        <button
          type="button"
          onClick={() => setEditing('new')}
          disabled={full}
          title={full ? `A quiz can have at most ${QUESTION_LIMITS.maxQuestions} questions` : undefined}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 py-3 text-sm font-semibold text-muted transition-colors enabled:hover:border-brand enabled:hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PlusIcon className="size-4" />
          Add question
        </button>
      )}

      <ConfirmDialog
        open={confirmClear}
        tone="light"
        title="Remove all questions?"
        message={`All ${questions.length} questions will be taken out of this quiz. Nothing is saved until you save the quiz.`}
        confirmLabel="Remove all"
        cancelLabel="Cancel"
        onConfirm={() => {
          setConfirmClear(false)
          onChange([])
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </EditorCard>
  )
}
