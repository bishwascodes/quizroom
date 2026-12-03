import type { TileShape } from '../types/home'
import AnswerShapeTile from './AnswerShapeTile'
import { LockIcon } from './icons'

/**
 * open   – you can still pick it
 * chosen – your locked-in answer
 * dimmed – one of the answers you didn't pick (or time ran out)
 */
export type AnswerButtonState = 'open' | 'chosen' | 'dimmed'

interface AnswerButtonProps {
  index: number
  text: string
  shape: TileShape
  colorClass: string
  state: AnswerButtonState
  onChoose: (index: number) => void
}

const stateClasses: Record<AnswerButtonState, string> = {
  open: 'cursor-pointer hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70',
  chosen: 'ring-4 ring-white ring-offset-4 ring-offset-night',
  dimmed: 'opacity-30',
}

export default function AnswerButton({ index, text, shape, colorClass, state, onChoose }: AnswerButtonProps) {
  const isOpen = state === 'open'

  return (
    <button
      type="button"
      onClick={() => onChoose(index)}
      disabled={!isOpen}
      aria-label={`Answer ${index + 1}: ${text}`}
      aria-pressed={state === 'chosen'}
      className={`flex min-h-24 items-center gap-4 rounded-2xl px-5 py-5 text-left text-white transition sm:min-h-40 lg:min-h-48 ${colorClass} ${stateClasses[state]}`}
    >
      {isOpen && (
        <AnswerShapeTile
          shape={shape}
          colorClass="bg-white/20"
          className="size-12 rounded-xl sm:size-14"
          iconClassName="size-6"
        />
      )}

      <span className="min-w-0 flex-1 font-display text-xl font-bold break-words sm:text-2xl">{text}</span>

      {isOpen && (
        <kbd className="hidden rounded-md bg-black/20 px-2 py-0.5 font-sans text-sm font-semibold sm:block">
          {index + 1}
        </kbd>
      )}

      {state === 'chosen' && (
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink">
          <LockIcon className="size-3.5" />
          Your answer
        </span>
      )}
    </button>
  )
}
