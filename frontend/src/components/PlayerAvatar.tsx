import { getPlayerColorClass } from '../data/colors'
import type { PlayerColorId } from '../types/room'

interface PlayerAvatarProps {
  nickname: string
  colorId: PlayerColorId
  size?: 'sm' | 'lg'
  round?: boolean
}

const sizeClasses = {
  sm: 'size-7 rounded-lg text-xs',
  lg: 'size-28 rounded-3xl text-6xl',
}

export default function PlayerAvatar({ nickname, colorId, size = 'sm', round = false }: PlayerAvatarProps) {
  const initial = nickname.trim().charAt(0).toUpperCase() || '?'

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center font-display font-bold text-white ${sizeClasses[size]} ${round ? 'rounded-full!' : ''} ${getPlayerColorClass(colorId)}`}
    >
      {initial}
    </span>
  )
}
