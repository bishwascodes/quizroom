import { useEffect, useReducer, useRef } from 'react'
import { MockGameServer } from '../mock/MockGameServer'
import type { GameState, ServerEvent } from '../types/game'
import type { Room } from '../types/room'

function createInitialState(room: Room): GameState {
  return { phase: { kind: 'lobby' }, players: room.players, score: 0 }
}

/** Pure function: given the current state and a server event, return the new state. */
function gameReducer(state: GameState, event: ServerEvent): GameState {
  const { phase } = state

  switch (event.type) {
    case 'player-joined':
      if (state.players.some((p) => p.id === event.player.id)) return state
      return { ...state, players: [...state.players, event.player] }

    case 'get-ready':
      return {
        ...state,
        phase: {
          kind: 'get-ready',
          questionNumber: event.questionNumber,
          seconds: event.seconds,
          startsAt: event.startsAt,
        },
      }

    case 'question-started':
      return {
        ...state,
        phase: {
          kind: 'question',
          questionNumber: event.questionNumber,
          question: event.question,
          timeLimitSeconds: event.timeLimitSeconds,
          endsAt: event.endsAt,
          myAnswer: null,
          answeredCount: 0,
          playerCount: event.playerCount,
        },
      }

    case 'answer-accepted':
      if (phase.kind !== 'question') return state
      return { ...state, phase: { ...phase, myAnswer: { index: event.index, timeMs: event.timeMs } } }

    case 'answer-count':
      if (phase.kind !== 'question') return state
      return { ...state, phase: { ...phase, answeredCount: event.answered, playerCount: event.total } }

    case 'question-result':
      return {
        ...state,
        score: event.result.totalScore,
        phase: {
          kind: 'result',
          questionNumber: event.questionNumber,
          question: event.question,
          result: event.result,
          isLastQuestion: event.isLastQuestion,
        },
      }
  }
}

/**
 * Connects to the (mock) game server and turns its events into React state.
 * Swap MockGameServer for a SignalR connection later — the return value stays the same.
 */
export function useGame(room: Room, nickname: string) {
  const [state, dispatch] = useReducer(gameReducer, room, createInitialState)
  const serverRef = useRef<MockGameServer | null>(null)

  useEffect(() => {
    const server = new MockGameServer(room, nickname)
    serverRef.current = server
    const unsubscribe = server.subscribe(dispatch)
    server.connect()

    return () => {
      unsubscribe()
      server.disconnect()
      serverRef.current = null
    }
  }, [room, nickname])

  function submitAnswer(index: number) {
    serverRef.current?.submitAnswer(index)
  }

  return { ...state, submitAnswer }
}
