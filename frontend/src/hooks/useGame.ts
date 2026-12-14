import { HubConnectionBuilder, LogLevel, type HubConnection } from '@microsoft/signalr'
import { useEffect, useReducer, useRef } from 'react'
import type { PlayerSession } from '../context/playerSession'
import type { GamePhase, GameState, ServerEvent } from '../types/game'
import type { Room } from '../types/room'

type ConnectionAction =
  | { type: 'connection'; connected: boolean }
  | { type: 'stopped'; reason: Extract<GamePhase, { kind: 'stopped' }>['reason']; message: string }

function createInitialState(room: Room): GameState {
  // Reloaded mid-game: wait for the server to say which screen we're on.
  const phase: GamePhase = room.status === 'lobby' ? { kind: 'lobby' } : { kind: 'connecting' }
  return { phase, players: room.players, score: 0, connected: true }
}

function gameReducer(state: GameState, event: ServerEvent | ConnectionAction): GameState {
  const { phase } = state

  switch (event.type) {
    case 'connection':
      return { ...state, connected: event.connected }

    case 'stopped':
      // Final results stay up even if the connection drops.
      if (phase.kind === 'game-over') return state
      return { ...state, phase: { kind: 'stopped', reason: event.reason, message: event.message } }

    case 'room-closed':
      return {
        ...state,
        phase: { kind: 'stopped', reason: 'room-closed', message: 'The host closed this room before the game started.' },
      }

    case 'player-joined':
      if (state.players.some((p) => p.id === event.player.id)) return state
      return { ...state, players: [...state.players, event.player] }

    case 'player-left':
      return { ...state, players: state.players.filter((p) => p.id !== event.playerId) }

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

    case 'scoreboard': {
      const you = event.leaderboard.find((entry) => entry.isYou)
      return {
        ...state,
        score: you?.score ?? state.score,
        phase: {
          kind: 'scoreboard',
          questionNumber: event.questionNumber,
          leaderboard: event.leaderboard,
          isLastQuestion: event.isLastQuestion,
        },
      }
    }

    case 'game-over': {
      const you = event.standings.find((entry) => entry.isYou)
      return {
        ...state,
        score: you?.score ?? state.score,
        phase: { kind: 'game-over', standings: event.standings, stats: event.stats },
      }
    }
  }
}

// SignalR wraps the server's reason as "...HubException: <reason>".
function hubMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : ''
  const marker = 'HubException: '
  const at = text.indexOf(marker)
  return at >= 0 ? text.slice(at + marker.length) : "Couldn't join the game."
}

export function useGame(room: Room, session: PlayerSession) {
  const [state, dispatch] = useReducer(gameReducer, room, createInitialState)
  const connectionRef = useRef<HubConnection | null>(null)
  const yourName = session.nickname.toLowerCase()

  useEffect(() => {
    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/game')
      .withAutomaticReconnect() // retries after 0, 2, 10 and 30 seconds
      // The screens show connection trouble; also hides StrictMode's dev-only noise.
      .configureLogging(LogLevel.None)
      .build()

    // Ignore late events from a connection whose effect was already cleaned up.
    let stopped = false
    const send = (action: ServerEvent | ConnectionAction) => {
      if (!stopped) dispatch(action)
    }

    const join = async () => {
      try {
        await connection.invoke('JoinGame', room.code, session.token)
        send({ type: 'connection', connected: true })
      } catch (error) {
        send({ type: 'stopped', reason: 'unavailable', message: hubMessage(error) })
      }
    }

    connection.on('ServerEvent', (event: ServerEvent) => {
      // Your own arrival (e.g. from a second tab) isn't "another player".
      if (event.type === 'player-joined' && event.player.nickname.toLowerCase() === yourName) return
      send(event)
    })
    connection.onreconnecting(() => send({ type: 'connection', connected: false }))
    connection.onreconnected(() => void join())
    connection.onclose(() => send({ type: 'stopped', reason: 'offline', message: 'Lost the connection to the game.' }))

    connection
      .start()
      .then(join)
      .catch(() => send({ type: 'stopped', reason: 'offline', message: "Couldn't connect to the game." }))
    connectionRef.current = connection

    return () => {
      stopped = true
      connectionRef.current = null
      void connection.stop()
    }
  }, [room.code, session.token, yourName])

  function submitAnswer(index: number) {
    // A late or refused answer just doesn't lock in.
    connectionRef.current?.invoke('SubmitAnswer', index).catch(() => {})
  }

  return { ...state, submitAnswer }
}
