import type { PlayerColor, PlayerColorId } from '../types/room'

// Tailwind only generates classes it can see as full strings in the source,
// so the class names are written out here instead of being built dynamically.

export const tileColors = {
  red: 'bg-tile-red',
  blue: 'bg-tile-blue',
  amber: 'bg-tile-amber',
  green: 'bg-tile-green',
} as const

export const playerColors: PlayerColor[] = [
  { id: 'purple', label: 'Purple', bgClass: 'bg-brand' },
  { id: 'red', label: 'Red', bgClass: tileColors.red },
  { id: 'blue', label: 'Blue', bgClass: tileColors.blue },
  { id: 'amber', label: 'Amber', bgClass: tileColors.amber },
  { id: 'green', label: 'Green', bgClass: tileColors.green },
  { id: 'dark', label: 'Dark', bgClass: 'bg-ink' },
]

export function getPlayerColorClass(id: PlayerColorId): string {
  return playerColors.find((color) => color.id === id)?.bgClass ?? 'bg-brand'
}
