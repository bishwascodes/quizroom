import { useState } from 'react'
import { useNavigate } from 'react-router'
import { usePlayerSession, type PlayerSession } from '../context/playerSession'
import type { Player, Room } from '../types/room'
import ConfirmDialog from './ConfirmDialog'
import GameHeader from './GameHeader'
import LobbyPlayerList from './LobbyPlayerList'
import StatBox from './StatBox'
import YouCard from './YouCard'

interface LobbyScreenProps {
  room: Room
  session: PlayerSession
  /** Everyone else in the lobby (comes from the game server) */
  others: Player[]
}

export default function LobbyScreen({ room, session, others }: LobbyScreenProps) {
  const navigate = useNavigate()
  const { leaveRoom } = usePlayerSession()
  const [confirmingLeave, setConfirmingLeave] = useState(false)

  const you: Player = { id: 0, nickname: session.nickname, colorId: session.colorId }

  function handleLeave() {
    // TODO: tell the backend this player left so the host's list updates.
    navigate('/')
    leaveRoom()
  }

  return (
    <div className="flex min-h-svh flex-col bg-night text-white">
      <GameHeader title={room.title} code={room.code} onLeave={() => setConfirmingLeave(true)} />

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-4 px-4 pb-8 sm:px-6 md:grid-cols-2 md:gap-6">
        <YouCard nickname={session.nickname} colorId={session.colorId} />

        <div className="flex flex-col gap-4">
          <LobbyPlayerList you={you} others={others} />

          <div className="grid grid-cols-3 gap-3">
            <StatBox variant="tile" value={room.questionCount} label="questions" />
            <StatBox variant="tile" value={`${room.secondsPerQuestion}s`} label="per question" />
            <StatBox variant="tile" value={room.maxPoints.toLocaleString()} label="max points each" />
          </div>
        </div>
      </main>

      <ConfirmDialog
        open={confirmingLeave}
        title="Leave this game?"
        message="You'll be removed from the lobby. To play again you'll need to re-enter the code and pick a nickname."
        confirmLabel="Leave game"
        onConfirm={handleLeave}
        onCancel={() => setConfirmingLeave(false)}
      />
    </div>
  )
}
