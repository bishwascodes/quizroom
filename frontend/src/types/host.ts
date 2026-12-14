import type { RoomStatus } from './room'

// Dates are ISO strings in UTC ("2026-11-21T19:00:00Z").

// timed: every question runs its full time. host-advances: host moves on when ready.
export type QuizPacing = 'timed' | 'host-advances'

export interface LiveSession {
  code: string
  status: Extract<RoomStatus, 'lobby' | 'in-progress'>
  playerCount: number
}

export interface HostQuiz {
  id: number
  title: string
  category: string
  questionCount: number
  secondsPerQuestion: number
  pacing: QuizPacing
  isRandomized: boolean
  createdAt: string
  lastPlayedAt: string | null // null = never played
  liveSession: LiveSession | null
}

export interface QuizQuestion {
  text: string
  options: string[] // always 4, one per answer tile
  correctIndex: number
}

export interface QuizDetail {
  id: number
  title: string
  category: string
  secondsPerQuestion: number
  pacing: QuizPacing
  isRandomized: boolean
  questions: QuizQuestion[]
  liveSession: LiveSession | null
}

export interface SaveQuizRequest {
  title: string
  category: string
  secondsPerQuestion: number
  pacing: QuizPacing
  isRandomized: boolean
  questions: QuizQuestion[]
}

export interface CompletedGame {
  code: string
  quizId: number
  quizTitle: string // kept even if the quiz was deleted
  finishedAt: string
  playerCount: number
  winner: { nickname: string; score: number } | null
}
