import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { isNotFound } from '../api/client'
import { useRoom } from '../api/rooms'
import GetReadyScreen from '../components/GetReadyScreen'
import LobbyScreen from '../components/LobbyScreen'
import QuestionScreen from '../components/QuestionScreen'
import ResultScreen from '../components/ResultScreen'
import RoomMessage from '../components/RoomMessage'
import { usePlayerSession, type PlayerSession } from '../context/playerSession'
import { useGame } from '../hooks/useGame'
import type { Room } from '../types/room'

/** Picks the screen for the current game phase. */
function Game({ room: roomAtStart, session }: { room: Room; session: PlayerSession }) {
  // The game runs on the room as it was when you entered. If the room query
  // refetches later (e.g. on window focus), don't restart the game.
  // From then on, the game server's events keep the player list up to date.
  const [room] = useState(roomAtStart)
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
  const { data: room, error, isPending, refetch } = useRoom(code)

  if (isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-night text-sm text-white/70">
        <p role="status">Joining room {code}…</p>
      </div>
    )
  }

  // Only when there's no room data at all. A failed background refetch keeps the
  // last good data, and the game should carry on with it.
  if (!room && !isNotFound(error)) {
    return (
      <div className="flex min-h-svh items-center justify-center px-4">
        <RoomMessage
          code={code}
          title="Couldn't reach the server"
          message="We couldn't load this room. Check your connection and try again."
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  // The server's list includes you. If you're not in it (e.g. the backend
  // restarted and forgot you), you have to pick a nickname again.
  const yourName = session?.nickname.toLowerCase()
  const isInRoom = room?.players.some((player) => player.nickname.toLowerCase() === yourName) ?? false

  // Room not found, can't be joined, or no nickname for it yet:
  // the nickname page shows the right form or message.
  if (!room || room.status !== 'lobby' || !session || session.roomCode !== room.code || !isInRoom) {
    return <Navigate to={`/join/${code}`} replace />
  }

  // The lobby and the game take "everyone except you".
  const roomWithoutYou: Room = {
    ...room,
    players: room.players.filter((player) => player.nickname.toLowerCase() !== yourName),
  }

  return <Game key={room.code} room={roomWithoutYou} session={session} />
}
