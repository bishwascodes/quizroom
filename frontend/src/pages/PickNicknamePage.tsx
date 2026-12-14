import type { ReactNode } from 'react'
import { useParams } from 'react-router'
import { isNotFound } from '../api/client'
import { useRoom } from '../api/rooms'
import FinishedRoomResults from '../components/FinishedRoomResults'
import { FlagIcon, OfflineIcon, SearchIcon, StopwatchIcon } from '../components/icons'
import NicknameForm from '../components/NicknameForm'
import RoomCard from '../components/RoomCard'
import RoomMessage, { RoomName } from '../components/RoomMessage'
import SimpleHeader from '../components/SimpleHeader'

const iconClass = 'size-9'

// isMessage swaps the header: message cards have their own "Enter a different code" button.
function usePageContent(code: string): { content: ReactNode; isMessage: boolean } {
  const { data: room, error, isPending, refetch } = useRoom(code)

  if (isPending) {
    return {
      isMessage: false,
      content: (
        <p role="status" className="text-center text-sm text-muted">
          Looking up room {code}...
        </p>
      ),
    }
  }

  if (isNotFound(error)) {
    return {
      isMessage: true,
      content: (
        <RoomMessage
          icon={<SearchIcon className={`${iconClass} text-brand`} />}
          title="Room not found"
          message={
            <>
              There's no room with the code <RoomName code={code} />. Check the code with your host and try again.
            </>
          }
        />
      ),
    }
  }

  if (!room) {
    return {
      isMessage: true,
      content: (
        <RoomMessage
          icon={<OfflineIcon className={`${iconClass} text-tile-red`} />}
          title="Couldn't reach the server"
          message={
            <>
              We couldn't load room <RoomName code={code} />. Check your connection and try again.
            </>
          }
          onRetry={() => refetch()}
        />
      ),
    }
  }

  if (room.status === 'in-progress') {
    const progress = room.currentQuestion
      ? ` is on question ${room.currentQuestion} of ${room.questionCount}.`
      : ' has already started.'
    return {
      isMessage: true,
      content: (
        <RoomMessage
          icon={<StopwatchIcon className={`${iconClass} text-tile-amber`} />}
          title="This game has already started"
          message={
            <>
              <RoomName title={room.title} code={room.code} />
              {progress} New players can't join once the host starts.
            </>
          }
        />
      ),
    }
  }

  if (room.status === 'finished') {
    // A game that ended without saved scores just gets the message.
    if (room.finalStandings) {
      return { isMessage: true, content: <FinishedRoomResults room={room} standings={room.finalStandings} /> }
    }
    return {
      isMessage: true,
      content: (
        <RoomMessage
          icon={<FlagIcon className={`${iconClass} text-tile-green`} />}
          title="This quiz is over"
          message={
            <>
              <RoomName title={room.title} code={room.code} /> has finished. Ask your host for a new code to play
              again.
            </>
          }
        />
      ),
    }
  }

  return {
    isMessage: false,
    content: (
      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-10">
        <RoomCard room={room} />
        <NicknameForm room={room} />
      </div>
    ),
  }
}

export default function PickNicknamePage() {
  const code = (useParams().code ?? '').toUpperCase()
  const { content, isMessage } = usePageContent(code)

  return (
    <div className="flex min-h-svh flex-col">
      <SimpleHeader action={isMessage ? 'admin-login' : 'change-code'} />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 md:py-16">
        {content}
      </main>
    </div>
  )
}
