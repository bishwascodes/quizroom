import { useId, useRef, useState, type ChangeEvent } from 'react'
import type { QuizQuestion } from '../../../types/host'
import { plural } from '../../../utils/format'
import { parseQuestions, QUESTION_LIMITS } from '../../../utils/parseQuestions'
import EditorCard from './EditorCard'
import { inputClass } from './editorStyles'

const MAX_FILE_BYTES = 200 * 1024
const PROBLEMS_SHOWN = 6

const example = `What is the capital of France?
Berlin
*Paris
Madrid
Rome

Which planet is closest to the sun?
*Mercury
Venus
Earth
Mars`

interface ImportQuestionsCardProps {
  existingCount: number
  disabled: boolean
  onImport: (questions: QuizQuestion[]) => void
}

export default function ImportQuestionsCard({ existingCount, disabled, onImport }: ImportQuestionsCardProps) {
  const [text, setText] = useState('')
  const [fileError, setFileError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const textId = useId()
  const helpId = useId()

  const parsed = parseQuestions(text)
  const roomLeft = QUESTION_LIMITS.maxQuestions - existingCount
  const tooMany = parsed.questions.length > roomLeft
  const canImport = !disabled && parsed.blockCount > 0 && parsed.invalidCount === 0 && !tooMany
  const validCount = parsed.blockCount - parsed.invalidCount

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so picking the same file again still fires a change
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.txt')) {
      setFileError('Choose a .txt file.')
    } else if (file.size > MAX_FILE_BYTES) {
      setFileError('That file is over 200 KB.')
    } else {
      setFileError(null)
      setText(await file.text())
    }
  }

  function handleImport() {
    if (!canImport) return
    onImport(parsed.questions)
    setText('')
  }

  return (
    <EditorCard title="Import questions">
      <p id={helpId} className="text-sm text-muted">
        One question per block, with a blank line between blocks. Put the question first, then 4 answers,
        and mark the correct one with <code className="rounded bg-gray-100 px-1 font-mono text-ink">*</code>.
      </p>

      <label htmlFor={textId} className="sr-only">
        Questions to import
      </label>
      <textarea
        id={textId}
        value={text}
        onChange={(event) => setText(event.target.value)}
        disabled={disabled}
        aria-describedby={helpId}
        rows={9}
        spellCheck={false}
        placeholder={example}
        className={`${inputClass} mt-3 resize-y border-gray-200 font-mono text-[13px] leading-relaxed focus:border-brand focus:ring-brand/20`}
      />

      <div aria-live="polite" className="mt-2 text-sm">
        {fileError && <p className="text-tile-red">{fileError}</p>}
        {parsed.blockCount > 0 && (
          <p className="font-semibold">
            <span className="text-tile-green">{validCount} valid</span>
            {parsed.invalidCount > 0 && <span className="text-tile-red"> - {parsed.invalidCount} needs fixing</span>}
          </p>
        )}
        {parsed.problems.length > 0 && (
          <ul className="mt-1 space-y-0.5 text-tile-red">
            {parsed.problems.slice(0, PROBLEMS_SHOWN).map((problem) => (
              <li key={`${problem.line}-${problem.message}`}>{problem.message}</li>
            ))}
            {parsed.problems.length > PROBLEMS_SHOWN && (
              <li className="text-muted">and {parsed.problems.length - PROBLEMS_SHOWN} more...</li>
            )}
          </ul>
        )}
        {parsed.invalidCount === 0 && tooMany && (
          <p className="text-tile-red">
            A quiz can have up to {QUESTION_LIMITS.maxQuestions} questions. There's room for{' '}
            {plural(Math.max(roomLeft, 0), 'more question', 'more questions')}.
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input ref={fileInput} type="file" accept=".txt,text/plain" onChange={handleFile} className="hidden" />
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={disabled}
          className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
        >
          Upload .txt
        </button>
        {text !== '' && (
          <button
            type="button"
            onClick={() => {
              setText('')
              setFileError(null)
            }}
            disabled={disabled}
            className="rounded-xl px-3 py-2 text-sm font-semibold text-muted hover:text-ink disabled:opacity-50"
          >
            Clear
          </button>
        )}
        <button
          type="button"
          onClick={handleImport}
          disabled={!canImport}
          className="ml-auto rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {validCount > 0 && parsed.invalidCount === 0
            ? `Import ${plural(validCount, 'question', 'questions')}`
            : 'Import questions'}
        </button>
      </div>
    </EditorCard>
  )
}
