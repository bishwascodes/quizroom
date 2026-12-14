import type { LeaderboardEntry } from './game'
import type { QuizPacing } from './host'
import type { Player, RoomStatus } from './room'

export interface HostSession {
  code: string
  quizId: number
  title: string
  questionCount: number
  secondsPerQuestion: number
  pacing: QuizPacing
  isRandomized: boolean
  status: RoomStatus
  currentQuestion: number | null // 1-based, only while in progress
  players: Player[]
  // Also null when in progress but the server restarted and lost the game.
  game: HostGame | null
  finalStandings: LeaderboardEntry[] | null
  // null for older games
  questionBreakdown: QuestionSummary[] | null
}

export interface QuestionSummary {
  number: number
  text: string
  options: string[]
  correctIndex: number
  answerCounts: number[]
  answeredCount: number
  correctCount: number
  averageResponseMs: number | null
}

// closed: time's up or everyone answered, waiting for the host to move on
export type LiveGamePhase = 'get-ready' | 'question' | 'closed'

export interface HostGame {
  phase: LiveGamePhase
  questionNumber: number
  questionCount: number
  question: { text: string; options: string[]; correctIndex: number }
  timeLimitSeconds: number
  phaseEndsAt: number // ms timestamp, 0 when closed
  answeredCount: number
  // connected when the question opened, plus anyone who answered
  expectedCount: number
  answerCounts: number[]
  isLastQuestion: boolean
  scoreboardShown: boolean
  leaderboard: LeaderboardEntry[]
}
