import { createContext, useContext } from 'react'
import type { PlayerColorId } from '../types/room'

export interface PlayerSession {
  roomCode: string
  nickname: string
  colorId: PlayerColorId
  // proves it's you when reconnecting; players have no login
  token: string
}

export interface PlayerSessionContextValue {
  session: PlayerSession | null
  joinRoom: (session: PlayerSession) => void
  leaveRoom: () => void
}

export const PlayerSessionContext = createContext<PlayerSessionContextValue | null>(null)

export function usePlayerSession(): PlayerSessionContextValue {
  const value = useContext(PlayerSessionContext)
  if (!value) {
    throw new Error('usePlayerSession must be used inside <PlayerSessionProvider>')
  }
  return value
}
