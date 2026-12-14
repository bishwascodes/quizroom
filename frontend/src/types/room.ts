import type { LeaderboardEntry } from './game'

export type RoomStatus = 'lobby' | 'in-progress' | 'finished'

export type PlayerColorId = 'purple' | 'red' | 'blue' | 'amber' | 'green' | 'dark'

export interface Player {
  id: number
  nickname: string
  colorId: PlayerColorId
}

export interface Room {
  code: string
  title: string
  category: string
  hostName: string
  questionCount: number
  secondsPerQuestion: number
  maxPoints: number
  status: RoomStatus
  currentQuestion: number | null // 1-based, only while in progress
  players: Player[]
  // only once finished, and null if no scores were saved
  finalStandings: LeaderboardEntry[] | null
}

export interface PlayerColor {
  id: PlayerColorId
  label: string
  bgClass: string
}
