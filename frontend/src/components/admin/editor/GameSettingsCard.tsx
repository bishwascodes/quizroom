import { useId } from 'react'
import type { QuizPacing } from '../../../types/host'
import EditorCard from './EditorCard'

export interface GameSettings {
  secondsPerQuestion: number
  pacing: QuizPacing
  isRandomized: boolean
}

// Must match QuizValidator.AllowedSeconds on the server.
const SECONDS = [10, 20, 30, 60]

const pacings: { value: QuizPacing; label: string; hint: string }[] = [
  { value: 'timed', label: 'Timed', hint: 'Each question runs for its full time.' },
  { value: 'host-advances', label: 'Host advances', hint: "You move to the next question when you're ready." },
]

interface GameSettingsCardProps {
  settings: GameSettings
  disabled: boolean
  onChange: (change: Partial<GameSettings>) => void
}

// Real radio buttons underneath so arrow keys work.
function Segmented<T extends string | number>({
  legend,
  name,
  options,
  value,
  disabled,
  onChange,
}: {
  legend: string
  name: string
  options: { value: T; label: string }[]
  value: T
  disabled: boolean
  onChange: (value: T) => void
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-semibold text-ink">{legend}</legend>
      <div className="mt-2 flex rounded-xl bg-gray-100 p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex-1 cursor-pointer rounded-lg px-2 py-1.5 text-center text-sm font-semibold whitespace-nowrap text-muted transition-colors has-checked:bg-white has-checked:text-ink has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-brand has-disabled:cursor-not-allowed"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function GameSettingsCard({ settings, disabled, onChange }: GameSettingsCardProps) {
  const name = useId()
  const switchLabel = useId()
  const switchHint = useId()

  return (
    <EditorCard title="Game settings">
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p id={switchLabel} className="text-sm font-semibold text-ink">
              Randomize question order
            </p>
            <p id={switchHint} className="mt-0.5 text-xs text-muted">
              Every game shuffles the questions.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.isRandomized}
            aria-labelledby={switchLabel}
            aria-describedby={switchHint}
            disabled={disabled}
            onClick={() => onChange({ isRandomized: !settings.isRandomized })}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
              settings.isRandomized ? 'bg-brand' : 'bg-gray-300'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${
                settings.isRandomized ? 'translate-x-5' : ''
              }`}
            />
          </button>
        </div>

        <div>
          <Segmented
            legend="Pacing"
            name={`${name}-pacing`}
            options={pacings}
            value={settings.pacing}
            disabled={disabled}
            onChange={(pacing) => onChange({ pacing })}
          />
          <p className="mt-1.5 text-xs text-muted">{pacings.find((p) => p.value === settings.pacing)?.hint}</p>
        </div>

        <div>
          <Segmented
            legend="Time per question"
            name={`${name}-seconds`}
            options={SECONDS.map((s) => ({ value: s, label: `${s}s` }))}
            value={settings.secondsPerQuestion}
            disabled={disabled}
            onChange={(secondsPerQuestion) => onChange({ secondsPerQuestion })}
          />
          {settings.pacing === 'host-advances' && (
            <p className="mt-1.5 text-xs text-muted">The longest players get to answer each question.</p>
          )}
        </div>
      </div>
    </EditorCard>
  )
}
