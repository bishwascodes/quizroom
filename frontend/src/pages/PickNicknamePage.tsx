import { useParams } from 'react-router'
import NicknameForm from '../components/NicknameForm'
import RoomCard from '../components/RoomCard'
import RoomMessage from '../components/RoomMessage'
import SimpleHeader from '../components/SimpleHeader'
import { findRoom } from '../data/rooms'
import type { Room } from '../types/room'

function PageContent({ code, room }: { code: string; room: Room | undefined }) {
  if (!room) {
    return (
      <RoomMessage
        code={code}
        title="Room not found"
        message="Check the code with your host and try again."
      />
    )
  }

  if (room.status === 'in-progress') {
    return (
      <RoomMessage
        code={room.code}
        title="This game has already started"
        message="New players can only join while the host is waiting in the lobby."
      />
    )
  }

  if (room.status === 'finished') {
    return (
      <RoomMessage
        code={room.code}
        title="This quiz is over"
        message={`${room.title} has finished. Ask your host for a new code to play again.`}
      />
    )
  }

  // status === 'lobby' : players can still join
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-10">
      <RoomCard room={room} />
      <NicknameForm room={room} />
    </div>
  )
}

export default function PickNicknamePage() {
  const code = (useParams().code ?? '').toUpperCase()
  const room = findRoom(code)

  return (
    <div className="flex min-h-svh flex-col">
      <SimpleHeader />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 md:py-16">
        <PageContent code={code} room={room} />
      </main>
    </div>
  )
}
