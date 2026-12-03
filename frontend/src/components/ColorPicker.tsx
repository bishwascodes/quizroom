import { playerColors } from '../data/colors'
import type { PlayerColorId } from '../types/room'

interface ColorPickerProps {
  selected: PlayerColorId
  onSelect: (id: PlayerColorId) => void
  /** Letter shown on the selected swatch (first letter of the nickname) */
  initial: string
}

export default function ColorPicker({ selected, onSelect, initial }: ColorPickerProps) {
  return (
    <div role="radiogroup" aria-label="Pick your colour" className="flex flex-wrap gap-2">
      {playerColors.map((color) => {
        const isSelected = color.id === selected
        return (
          <button
            key={color.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={color.label}
            onClick={() => onSelect(color.id)}
            className={`flex size-12 items-center justify-center rounded-xl font-display text-lg font-bold text-white transition-transform hover:scale-105 focus-visible:outline-none ${color.bgClass} ${
              isSelected
                ? 'ring-2 ring-brand ring-offset-2 ring-offset-page'
                : 'focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:ring-offset-2'
            }`}
          >
            {isSelected && initial}
          </button>
        )
      })}
    </div>
  )
}
