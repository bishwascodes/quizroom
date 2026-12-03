import type { TileShape } from '../types/home'
import { tileColors } from './colors'

/** The four answer slots, in order. Keyboard keys 1–4 match this order. */
export const answerShapes: { shape: TileShape; colorClass: string }[] = [
  { shape: 'triangle', colorClass: tileColors.red },
  { shape: 'diamond', colorClass: tileColors.blue },
  { shape: 'circle', colorClass: tileColors.amber },
  { shape: 'square', colorClass: tileColors.green },
]
