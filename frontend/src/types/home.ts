export interface NavLink {
  label: string
  href: string
}

export interface Step {
  number: number
  title: string
  description: string
}

export type TileShape = 'triangle' | 'diamond' | 'circle' | 'square'

export interface AnswerTile {
  shape: TileShape
  /** Tailwind background class for the tile */
  colorClass: string
  /** Slight rotation so the tiles look playful */
  rotateClass: string
}
