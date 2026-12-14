import type { PlayerQuestion } from './question'
import type { Player } from './room'

export interface MyAnswer {
  index: number
  timeMs: number // measured by the server
}

export interface LeaderboardEntry {
  playerId: number
  nickname: string
  score: number
  rank: number
  isYou: boolean
}

export type ResultOutcome = 'correct' | 'incorrect' | 'no-answer'

export interface QuestionResult {
  outcome: ResultOutcome
  pointsEarned: number
  chosenIndex: number | null
  correctIndex: number
  responseTimeMs: number | null
  totalScore: number
  rank: number
  // +1 = up one place, -2 = down two, 0 = same or first question
  rankChange: number
  leaderboard: LeaderboardEntry[]
}

export interface GameStats {
  rank: number
  playerCount: number
  correctCount: number
  questionCount: number
  averageAnswerMs: number | null // null if you never answered
}

// startsAt/endsAt are timestamps (ms) so every client counts down to the same moment.
export type ServerEvent =
  | { type: 'player-joined'; player: Player }
  | { type: 'player-left'; playerId: number }
  | { type: 'get-ready'; questionNumber: number; seconds: number; startsAt: number }
  | {
      type: 'question-started'
      questionNumber: number
      question: PlayerQuestion
      timeLimitSeconds: number
      endsAt: number
      playerCount: number
    }
  | { type: 'answer-accepted'; index: number; timeMs: number }
  | { type: 'answer-count'; answered: number; total: number }
  | {
      type: 'question-result'
      questionNumber: number
      question: PlayerQuestion
      result: QuestionResult
      isLastQuestion: boolean
    }
  | { type: 'scoreboard'; questionNumber: number; leaderboard: LeaderboardEntry[]; isLastQuestion: boolean }
  | { type: 'room-closed' }
  | { type: 'game-over'; standings: LeaderboardEntry[]; stats: GameStats }

export type GamePhase =
  | { kind: 'connecting' }
  | { kind: 'lobby' }
  | { kind: 'get-ready'; questionNumber: number; seconds: number; startsAt: number }
  | {
      kind: 'question'
      questionNumber: number
      question: PlayerQuestion
      timeLimitSeconds: number
      endsAt: number
      myAnswer: MyAnswer | null
      answeredCount: number
      playerCount: number
    }
  | {
      kind: 'result'
      questionNumber: number
      question: PlayerQuestion
      result: QuestionResult
      isLastQuestion: boolean
    }
  | {
      kind: 'scoreboard'
      questionNumber: number
      leaderboard: LeaderboardEntry[]
      isLastQuestion: boolean
    }
  | {
      kind: 'game-over'
      standings: LeaderboardEntry[]
      stats: GameStats
    }
  | { kind: 'stopped'; reason: 'room-closed' | 'unavailable' | 'offline'; message: string }

export type ScoreboardPhase = Extract<GamePhase, { kind: 'scoreboard' }>
export type QuestionPhase = Extract<GamePhase, { kind: 'question' }>
export type ResultPhase = Extract<GamePhase, { kind: 'result' }>
export type GameOverPhase = Extract<GamePhase, { kind: 'game-over' }>

export interface GameState {
  phase: GamePhase
  players: Player[] // everyone except you
  score: number
  connected: boolean
}
