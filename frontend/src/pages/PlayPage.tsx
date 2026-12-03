import { Navigate, useParams } from 'react-router'
import GetReadyScreen from '../components/GetReadyScreen'
import LobbyScreen from '../components/LobbyScreen'
import QuestionScreen from '../components/QuestionScreen'
import ResultScreen from '../components/ResultScreen'
import { usePlayerSession, type PlayerSession } from '../context/playerSession'
import { findRoom } from '../data/rooms'
import { useGame } from '../hooks/useGame'
import type { Room } from '../types/room'

/** Picks the screen for the current game phase. */
function Game({ room, session }: { room: Room; session: PlayerSession }) {
  const { phase, players, score, submitAnswer } = useGame(room, session.nickname)
  const common = { room, nickname: session.nickname, score }

  // `key` makes React start each question's screen fresh (timers, animations).
  switch (phase.kind) {
    case 'lobby':
      return <LobbyScreen room={room} session={session} others={players} />
    case 'get-ready':
      return (
        <GetReadyScreen
          key={`ready-${phase.questionNumber}`}
          {...common}
          questionNumber={phase.questionNumber}
          startsAt={phase.startsAt}
          totalSeconds={phase.seconds}
        />
      )
    case 'question':
      return (
        <QuestionScreen
          key={`question-${phase.questionNumber}`}
          {...common}
          phase={phase}
          onAnswer={submitAnswer}
        />
      )
    case 'result':
      return <ResultScreen key={`result-${phase.questionNumber}`} {...common} phase={phase} />
  }
}

export default function PlayPage() {
  const code = (useParams().code ?? '').toUpperCase()
  const { session } = usePlayerSession()
  const room = findRoom(code)

  // No nickname for this room yet, or the room can't be joined:
  // the nickname page shows the right form or message.
  if (!room || room.status !== 'lobby' || !session || session.roomCode !== room.code) {
    return <Navigate to={`/join/${code}`} replace />
  }

  return <Game room={room} session={session} />
}
