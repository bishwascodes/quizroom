import { useState, type ReactNode } from 'react'
import { PlayerSessionContext, type PlayerSession } from './playerSession'

// sessionStorage: survives a refresh, gone when the tab closes. Fits one game.
const STORAGE_KEY = 'quizroom.playerSession'

function loadSession(): PlayerSession | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as Partial<PlayerSession>
    if (
      typeof data.roomCode === 'string' &&
      typeof data.nickname === 'string' &&
      typeof data.colorId === 'string' &&
      typeof data.token === 'string'
    ) {
      return data as PlayerSession
    }
  } catch {
    // Bad JSON or storage blocked: start with no session.
  }
  return null
}

export default function PlayerSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<PlayerSession | null>(loadSession)

  function joinRoom(newSession: PlayerSession) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(newSession))
    setSession(newSession)
  }

  function leaveRoom() {
    sessionStorage.removeItem(STORAGE_KEY)
    setSession(null)
  }

  return (
    <PlayerSessionContext.Provider value={{ session, joinRoom, leaveRoom }}>
      {children}
    </PlayerSessionContext.Provider>
  )
}
