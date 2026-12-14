import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { isNotFound } from '../api/client'
import { useRoom } from '../api/rooms'
import GameOverScreen from '../components/GameOverScreen'
import GetReadyScreen from '../components/GetReadyScreen'
import LobbyScreen from '../components/LobbyScreen'
import QuestionScreen from '../components/QuestionScreen'
import ResultScreen from '../components/ResultScreen'
import ScoreboardScreen from '../components/ScoreboardScreen'
import { FlagIcon, OfflineIcon } from '../components/icons'
import RoomMessage, { RoomName } from '../components/RoomMessage'
import { usePlayerSession, type PlayerSession } from '../context/playerSession'
import { useGame } from '../hooks/useGame'
import type { GamePhase } from '../types/game'
import type { Player, Room } from '../types/room'

function Game({ room: roomAtStart, session }: { room: Room; session: PlayerSession }) {
  // Frozen on entry so a refetch (e.g. on window focus) can't restart the game.
  const [room] = useState(roomAtStart)
  const { phase, players, score, connected, submitAnswer } = useGame(room, session)

  return (
    <>
      {!connected && (
        <p
          role="status"
          className="fixed inset-x-0 top-0 z-10 bg-podium-gold py-1.5 text-center text-sm font-semibold text-ink"
        >
          Connection lost. Reconnecting...
        </p>
      )}
      <GameScreen room={room} session={session} phase={phase} players={players} score={score} onAnswer={submitAnswer} />
    </>
  )
}

interface GameScreenProps {
  room: Room
  session: PlayerSession
  phase: GamePhase
  players: Player[]
  score: number
  onAnswer: (index: number) => void
}

function GameScreen({ room, session, phase, players, score, onAnswer }: GameScreenProps) {
  const common = { room, nickname: session.nickname, score }

  // key resets each question's screen (timers, animations).
  switch (phase.kind) {
    case 'connecting':
      return (
        <div className="flex min-h-svh items-center justify-center bg-night text-sm text-white/70">
          <p role="status">Rejoining the game...</p>
        </div>
      )
    case 'stopped':
      return (
        <div className="flex min-h-svh items-center justify-center px-4">
          <RoomMessage
            icon={
              phase.reason === 'offline' ? (
                <OfflineIcon className="size-9 text-tile-red" />
              ) : (
                <FlagIcon className="size-9 text-tile-amber" />
              )
            }
            title={phase.reason === 'room-closed' ? 'This room was closed' : "You're out of the game"}
            message={phase.message}
            onRetry={phase.reason === 'offline' ? () => window.location.reload() : undefined}
          />
        </div>
      )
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
          onAnswer={onAnswer}
        />
      )
    case 'result':
      return <ResultScreen key={`result-${phase.questionNumber}`} {...common} phase={phase} />
    case 'scoreboard':
      return <ScoreboardScreen key={`scoreboard-${phase.questionNumber}`} {...common} phase={phase} />
    case 'game-over':
      return <GameOverScreen room={room} phase={phase} />
  }
}

export default function PlayPage() {
  const code = (useParams().code ?? '').toUpperCase()
  const { session } = usePlayerSession()
  const { data: room, error, isPending, refetch } = useRoom(code)

  if (isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-night text-sm text-white/70">
        <p role="status">Joining room {code}...</p>
      </div>
    )
  }

  // Only with no data at all: a failed background refetch keeps the last good data.
  if (!room && !isNotFound(error)) {
    return (
      <div className="flex min-h-svh items-center justify-center px-4">
        <RoomMessage
          icon={<OfflineIcon className="size-9 text-tile-red" />}
          title="Couldn't reach the server"
          message={
            <>
              We couldn't load room <RoomName code={code} />. Check your connection and try again.
            </>
          }
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  // Missing from the list (e.g. the backend restarted): pick a nickname again.
  const yourName = session?.nickname.toLowerCase()
  const isInRoom = room?.players.some((player) => player.nickname.toLowerCase() === yourName) ?? false

  // The join page shows the right form or message for all of these.
  if (!room || room.status === 'finished' || !session || session.roomCode !== room.code || !isInRoom) {
    return <Navigate to={`/join/${code}`} replace />
  }

  const roomWithoutYou: Room = {
    ...room,
    players: room.players.filter((player) => player.nickname.toLowerCase() !== yourName),
  }

  return <Game key={room.code} room={roomWithoutYou} session={session} />
}
