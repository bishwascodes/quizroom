import { useParams } from 'react-router'
import { isNotFound } from '../api/client'
import { useRoom } from '../api/rooms'
import NicknameForm from '../components/NicknameForm'
import RoomCard from '../components/RoomCard'
import RoomMessage from '../components/RoomMessage'
import SimpleHeader from '../components/SimpleHeader'

function PageContent({ code }: { code: string }) {
  const { data: room, error, isPending, refetch } = useRoom(code)

  if (isPending) {
    return (
      <p role="status" className="text-center text-sm text-muted">
        Looking up room {code}…
      </p>
    )
  }

  if (isNotFound(error)) {
    return (
      <RoomMessage
        code={code}
        title="Room not found"
        message="Check the code with your host and try again."
      />
    )
  }

  if (!room) {
    // Any other error: the backend is down or answered with a server error.
    return (
      <RoomMessage
        code={code}
        title="Couldn't reach the server"
        message="We couldn't load this room. Check your connection and try again."
        onRetry={() => refetch()}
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

  return (
    <div className="flex min-h-svh flex-col">
      <SimpleHeader />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 md:py-16">
        <PageContent code={code} />
      </main>
    </div>
  )
}
