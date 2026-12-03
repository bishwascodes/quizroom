import { mockLatePlayers } from '../data/rooms'
import type { LeaderboardEntry, ResultOutcome, ServerEvent } from '../types/game'
import type { PlayerQuestion } from '../types/question'
import type { Player, Room } from '../types/room'
import { calculatePoints } from '../utils/scoring'
import { mockQuestions, type MockQuestion } from './questions'

/*
 * A pretend game server that runs in the browser.
 *
 * It behaves like the real backend will: it decides when things happen,
 * keeps the answer key and the scores, and PUSHES events to the player.
 * The player only sends one thing back: submitAnswer(index).
 *
 * When the ASP.NET + SignalR backend exists, useGame swaps this class for
 *   connection.on("ServerEvent", dispatch) / connection.invoke("SubmitAnswer", index)
 * and none of the screens need to change.
 */

const LOBBY_JOIN_EVERY_MS = 2000
const LOBBY_DEMO_MS = 10_000 // demo "host" starts the game after this
const GET_READY_SECONDS = 3
const RESULT_SHOWN_MS = 6000 // how long results stay up before the next question
const FAKE_CORRECT_CHANCE = 0.7
const FAKE_FASTEST_MS = 2000
const FAKE_SLOWEST_MS = 15_000
const YOU_ID = 0

interface FakeAnswer {
  playerId: number
  index: number
  timeMs: number
  answered: boolean
}

function randomBetween(min: number, max: number): number {
  return Math.round(min + Math.random() * (max - min))
}

function toPlayerQuestion(question: MockQuestion): PlayerQuestion {
  // Strip the answer before it "leaves the server".
  return { id: question.id, text: question.text, options: question.options }
}

export class MockGameServer {
  private readonly room: Room
  private readonly yourNickname: string
  private listener: ((event: ServerEvent) => void) | null = null
  private timers: ReturnType<typeof setTimeout>[] = []

  private players: Player[] // everyone except you
  private scores = new Map<number, number>()
  private lastRanks = new Map<number, number>()

  private questionIndex = -1
  private questionOpen = false
  private questionStartedAt = 0
  private myAnswer: { index: number; timeMs: number } | null = null
  private fakeAnswers: FakeAnswer[] = []

  constructor(room: Room, yourNickname: string) {
    this.room = room
    this.yourNickname = yourNickname
    this.players = [...room.players]
  }

  subscribe(listener: (event: ServerEvent) => void): () => void {
    this.listener = listener
    return () => {
      if (this.listener === listener) this.listener = null
    }
  }

  /** Start the demo: players trickle into the lobby, then the "host" starts. */
  connect(): void {
    const yourName = this.yourNickname.toLowerCase()
    const latePlayers = mockLatePlayers.filter((p) => p.nickname.toLowerCase() !== yourName)

    latePlayers.forEach((player, i) => {
      this.after(LOBBY_JOIN_EVERY_MS * (i + 1), () => {
        this.players.push(player)
        this.emit({ type: 'player-joined', player })
      })
    })

    this.after(LOBBY_DEMO_MS, () => this.startGame())
  }

  disconnect(): void {
    this.timers.forEach(clearTimeout)
    this.timers = []
    this.listener = null
  }

  /** The one thing a player can send. Ignored if late, repeated or invalid. */
  submitAnswer(index: number): void {
    const question = this.currentQuestion()
    if (!this.questionOpen || this.myAnswer || !question) return
    if (index < 0 || index >= question.options.length) return

    this.myAnswer = { index, timeMs: Date.now() - this.questionStartedAt }
    this.emit({ type: 'answer-accepted', ...this.myAnswer })
    this.emitAnswerCount()
    this.endIfEveryoneAnswered()
  }

  // ---------------------------------------------------------------- game flow

  private startGame(): void {
    this.scores.set(YOU_ID, 0)
    this.players.forEach((player) => this.scores.set(player.id, 0))
    this.nextQuestion()
  }

  private nextQuestion(): void {
    this.questionIndex++
    this.emit({
      type: 'get-ready',
      questionNumber: this.questionIndex + 1,
      seconds: GET_READY_SECONDS,
      startsAt: Date.now() + GET_READY_SECONDS * 1000,
    })
    this.after(GET_READY_SECONDS * 1000, () => this.startQuestion())
  }

  private startQuestion(): void {
    const question = this.currentQuestion()
    if (!question) return

    const limitMs = this.room.secondsPerQuestion * 1000
    this.questionOpen = true
    this.myAnswer = null
    this.questionStartedAt = Date.now()

    // Decide now when and how each fake player will answer.
    const wrongIndexes = question.options.map((_, i) => i).filter((i) => i !== question.correctIndex)
    this.fakeAnswers = this.players.map((player) => {
      const isCorrect = Math.random() < FAKE_CORRECT_CHANCE
      return {
        playerId: player.id,
        index: isCorrect
          ? question.correctIndex
          : wrongIndexes[Math.floor(Math.random() * wrongIndexes.length)],
        timeMs: randomBetween(FAKE_FASTEST_MS, Math.min(FAKE_SLOWEST_MS, limitMs - 1000)),
        answered: false,
      }
    })

    this.emit({
      type: 'question-started',
      questionNumber: this.questionIndex + 1,
      question: toPlayerQuestion(question),
      timeLimitSeconds: this.room.secondsPerQuestion,
      endsAt: this.questionStartedAt + limitMs,
      playerCount: this.players.length + 1,
    })

    for (const fake of this.fakeAnswers) {
      this.after(fake.timeMs, () => {
        if (!this.questionOpen) return
        fake.answered = true
        this.emitAnswerCount()
        this.endIfEveryoneAnswered()
      })
    }

    // Time's up
    this.after(limitMs, () => this.endQuestion())
  }

  private endIfEveryoneAnswered(): void {
    if (this.myAnswer && this.fakeAnswers.every((fake) => fake.answered)) {
      this.endQuestion()
    }
  }

  private endQuestion(): void {
    const question = this.currentQuestion()
    if (!this.questionOpen || !question) return
    this.questionOpen = false

    const limitMs = this.room.secondsPerQuestion * 1000
    const pointsFor = (index: number, timeMs: number) =>
      index === question.correctIndex ? calculatePoints(timeMs, limitMs, this.room.maxPoints) : 0

    for (const fake of this.fakeAnswers) {
      if (fake.answered) this.addPoints(fake.playerId, pointsFor(fake.index, fake.timeMs))
    }
    const myPoints = this.myAnswer ? pointsFor(this.myAnswer.index, this.myAnswer.timeMs) : 0
    this.addPoints(YOU_ID, myPoints)

    const leaderboard = this.buildLeaderboard()
    const me = leaderboard.find((entry) => entry.isYou)!
    const previousRank = this.lastRanks.get(YOU_ID)
    this.lastRanks = new Map(leaderboard.map((entry) => [entry.playerId, entry.rank]))

    let outcome: ResultOutcome = 'no-answer'
    if (this.myAnswer) outcome = this.myAnswer.index === question.correctIndex ? 'correct' : 'incorrect'

    const lastIndex = Math.min(this.room.questionCount, mockQuestions.length) - 1
    const isLastQuestion = this.questionIndex >= lastIndex

    this.emit({
      type: 'question-result',
      questionNumber: this.questionIndex + 1,
      question: toPlayerQuestion(question),
      isLastQuestion,
      result: {
        outcome,
        pointsEarned: myPoints,
        chosenIndex: this.myAnswer?.index ?? null,
        correctIndex: question.correctIndex,
        responseTimeMs: this.myAnswer?.timeMs ?? null,
        totalScore: me.score,
        rank: me.rank,
        rankChange: previousRank === undefined ? 0 : previousRank - me.rank,
        leaderboard,
      },
    })

    if (!isLastQuestion) this.after(RESULT_SHOWN_MS, () => this.nextQuestion())
  }

  // ---------------------------------------------------------------- helpers

  private buildLeaderboard(): LeaderboardEntry[] {
    const everyone = [
      { id: YOU_ID, nickname: this.yourNickname, isYou: true },
      ...this.players.map((p) => ({ id: p.id, nickname: p.nickname, isYou: false })),
    ]
    return everyone
      .map((p) => ({ playerId: p.id, nickname: p.nickname, isYou: p.isYou, score: this.scores.get(p.id) ?? 0 }))
      .sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname))
      .map((entry, i) => ({ ...entry, rank: i + 1 }))
  }

  private emitAnswerCount(): void {
    const answered = this.fakeAnswers.filter((fake) => fake.answered).length + (this.myAnswer ? 1 : 0)
    this.emit({ type: 'answer-count', answered, total: this.players.length + 1 })
  }

  private addPoints(playerId: number, points: number): void {
    this.scores.set(playerId, (this.scores.get(playerId) ?? 0) + points)
  }

  private currentQuestion(): MockQuestion | undefined {
    return mockQuestions[this.questionIndex]
  }

  private after(ms: number, callback: () => void): void {
    this.timers.push(setTimeout(callback, ms))
  }

  private emit(event: ServerEvent): void {
    this.listener?.(event)
  }
}
