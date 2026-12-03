import type { PlayerQuestion } from './question'
import type { Player } from './room'

export interface MyAnswer {
  index: number
  /** How long after the question appeared you answered (measured by the server) */
  timeMs: number
}

export interface LeaderboardEntry {
  playerId: number
  nickname: string
  score: number
  rank: number
  isYou: boolean
}

export type ResultOutcome = 'correct' | 'incorrect' | 'no-answer'

/** Your personal result for one question, sent by the server when the question ends. */
export interface QuestionResult {
  outcome: ResultOutcome
  pointsEarned: number
  chosenIndex: number | null
  correctIndex: number
  responseTimeMs: number | null
  totalScore: number
  rank: number
  /** Places moved since the last question: +1 = up one, -2 = down two, 0 = same/first question */
  rankChange: number
  leaderboard: LeaderboardEntry[]
}

/**
 * Messages the server pushes to a player.
 * Today they come from MockGameServer; later the same shapes arrive over SignalR.
 * `startsAt` / `endsAt` are timestamps (ms) so every client counts down to the same moment.
 */
export type ServerEvent =
  | { type: 'player-joined'; player: Player }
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

/** Which screen the player sees on /play/:code. */
export type GamePhase =
  | { kind: 'lobby' }
  | { kind: 'get-ready'; questionNumber: number; seconds: number; startsAt: number }
  | {
      kind: 'question'
      questionNumber: number
      question: PlayerQuestion
      timeLimitSeconds: number
      endsAt: number
      /** null until you answer; set = "Answer locked in" */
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

export type QuestionPhase = Extract<GamePhase, { kind: 'question' }>
export type ResultPhase = Extract<GamePhase, { kind: 'result' }>

export interface GameState {
  phase: GamePhase
  /** Everyone in the game except you */
  players: Player[]
  /** Your total score */
  score: number
}
