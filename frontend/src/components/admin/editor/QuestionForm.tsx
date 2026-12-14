import { useId, useState } from 'react'
import { answerShapes } from '../../../data/answerShapes'
import type { QuizQuestion } from '../../../types/host'
import { QUESTION_LIMITS } from '../../../utils/parseQuestions'
import { checkQuestion, emptyDraft, hasProblems, toDraft, toQuestion } from '../../../utils/questionRules'
import { inputBorder, inputClass } from './editorStyles'

interface QuestionFormProps {
  question: QuizQuestion | null
  number: number
  onSave: (question: QuizQuestion) => void
  onCancel: () => void
}

export default function QuestionForm({ question, number, onSave, onCancel }: QuestionFormProps) {
  const [draft, setDraft] = useState(() => (question ? toDraft(question) : emptyDraft()))
  const [triedSaving, setTriedSaving] = useState(false)
  const id = useId()
  const problems = triedSaving ? checkQuestion(draft) : { options: [] }

  function setOption(index: number, value: string) {
    setDraft((d) => ({ ...d, options: d.options.map((o, i) => (i === index ? value : o)) }))
  }

  // No nested <form> inside the editor's form, so Enter and Save are handled here.
  function save() {
    setTriedSaving(true)
    const saved = toQuestion(draft)
    if (saved) onSave(saved)
  }

  return (
    <div
      role="group"
      aria-labelledby={`${id}-title`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
        // only single-line inputs; Enter in the textarea is a line break
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement && event.target.type === 'text') {
          event.preventDefault()
          save()
        }
      }}
      className="rounded-xl border border-brand/40 bg-brand-soft/40 p-4"
    >
      <p id={`${id}-title`} className="text-sm font-semibold text-ink">
        {question ? `Edit question ${number}` : `New question ${number}`}
      </p>

      <label htmlFor={`${id}-text`} className="mt-3 mb-1.5 block text-xs font-semibold text-ink">
        Question
      </label>
      <textarea
        id={`${id}-text`}
        rows={2}
        autoFocus
        value={draft.text}
        maxLength={QUESTION_LIMITS.questionLength + 50}
        onChange={(event) => setDraft((d) => ({ ...d, text: event.target.value }))}
        aria-invalid={problems.text !== undefined}
        aria-describedby={problems.text ? `${id}-text-error` : undefined}
        className={`${inputClass} ${inputBorder(problems.text !== undefined)} resize-y`}
      />
      {problems.text && (
        <p id={`${id}-text-error`} className="mt-1 text-xs text-tile-red">
          {problems.text}
        </p>
      )}

      <fieldset className="mt-4">
        <legend className="mb-1.5 text-xs font-semibold text-ink">Answers - select the correct one</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {draft.options.map((option, i) => {
            const error = problems.options[i]
            return (
              <div key={i}>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`${id}-correct`}
                    checked={draft.correctIndex === i}
                    onChange={() => setDraft((d) => ({ ...d, correctIndex: i }))}
                    aria-label={`Answer ${i + 1} is correct`}
                    className="size-4 shrink-0 accent-tile-green"
                  />
                  <span className={`size-2.5 shrink-0 rounded-full ${answerShapes[i].colorClass}`} aria-hidden="true" />
                  <input
                    type="text"
                    value={option}
                    maxLength={QUESTION_LIMITS.answerLength + 50}
                    onChange={(event) => setOption(i, event.target.value)}
                    aria-label={`Answer ${i + 1}`}
                    aria-invalid={error !== undefined}
                    aria-describedby={error ? `${id}-option-${i}-error` : undefined}
                    placeholder={`Answer ${i + 1}`}
                    className={`${inputClass} ${inputBorder(error !== undefined)}`}
                  />
                </div>
                {error && (
                  <p id={`${id}-option-${i}-error`} className="mt-1 ml-11 text-xs text-tile-red">
                    {error}
                  </p>
                )}
              </div>
            )
          })}
        </div>
        {problems.correct && <p className="mt-2 text-xs text-tile-red">{problems.correct}</p>}
      </fieldset>

      {triedSaving && hasProblems(problems) && (
        <p role="alert" className="sr-only">
          Fix the highlighted fields to save this question.
        </p>
      )}

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-ink"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => save()}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          {question ? 'Save question' : 'Add question'}
        </button>
      </div>
    </div>
  )
}
