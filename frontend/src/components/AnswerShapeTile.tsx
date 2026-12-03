import type { TileShape } from '../types/home'

function ShapeIcon({ shape }: { shape: TileShape }) {
  switch (shape) {
    case 'triangle':
      return <polygon points="12,5 20,19 4,19" />
    case 'diamond':
      return <polygon points="12,4 20,12 12,20 4,12" />
    case 'circle':
      return <circle cx="12" cy="12" r="7" />
    case 'square':
      return <rect x="6" y="6" width="12" height="12" rx="2" />
  }
}

interface AnswerShapeTileProps {
  shape: TileShape
  /** Tailwind background class, e.g. tileColors.red */
  colorClass: string
  /** Size, rounding, rotation etc. */
  className?: string
  iconClassName?: string
}

/** A coloured tile with a white ▲ ◆ ● ■ — the four answer colours. */
export default function AnswerShapeTile({
  shape,
  colorClass,
  className = 'size-9 rounded-lg',
  iconClassName = 'size-4',
}: AnswerShapeTileProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex items-center justify-center shadow-sm ${colorClass} ${className}`}
    >
      <svg viewBox="0 0 24 24" className={`fill-white ${iconClassName}`}>
        <ShapeIcon shape={shape} />
      </svg>
    </span>
  )
}
