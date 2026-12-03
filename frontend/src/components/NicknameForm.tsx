import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { usePlayerSession } from '../context/playerSession'
import { MAX_NICKNAME_LENGTH, MIN_NICKNAME_LENGTH, nicknameIdeas } from '../data/nicknameContent'
import type { PlayerColorId, Room } from '../types/room'
import { checkNickname, type NicknameStatus } from '../utils/nickname'
import ColorPicker from './ColorPicker'

interface NicknameFormProps {
  room: Room
}

/** Text + colour for the line under the input. null = show nothing. */
function getStatusMessage(status: NicknameStatus): { text: string; isError: boolean } | null {
  switch (status.kind) {
    case 'empty':
      return null
    case 'too-short':
      return { text: `At least ${MIN_NICKNAME_LENGTH} characters`, isError: true }
    case 'invalid-chars':
      return { text: 'Use letters, numbers, spaces, _ or -', isError: true }
    case 'taken':
      return { text: 'Already taken in this room', isError: true }
    case 'available':
      return { text: '✓ Available', isError: false }
  }
}

export default function NicknameForm({ room }: NicknameFormProps) {
  const [nickname, setNickname] = useState('')
  const [colorId, setColorId] = useState<PlayerColorId>('purple')
  const { joinRoom } = usePlayerSession()
  const navigate = useNavigate()

  const takenNames = room.players.map((player) => player.nickname)
  const status = checkNickname(nickname, takenNames)
  const message = getStatusMessage(status)
  const canJoin = status.kind === 'available'
  const hasError = message?.isError ?? false
  const initial = nickname.trim().charAt(0).toUpperCase() || '?'

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setNickname(event.target.value.slice(0, MAX_NICKNAME_LENGTH))
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canJoin) return

    // TODO: send { code, nickname, colorId } to the backend before entering the lobby.
    joinRoom({ roomCode: room.code, nickname: nickname.trim(), colorId })
    navigate(`/play/${room.code}`)
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Step indicator: step 1 = room code, step 2 = nickname */}
      <div className="mb-6 flex gap-1.5" role="img" aria-label="Step 2 of 2">
        <span className="h-1 w-16 rounded-full bg-brand" />
        <span className="h-1 w-16 rounded-full bg-brand" />
      </div>

      <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        What should we call you?
      </h2>
      <p className="mt-2 text-sm text-muted">
        Your nickname shows on the host's screen and the leaderboard.
      </p>

      <label htmlFor="nickname" className="sr-only">
        Nickname
      </label>
      <input
        id="nickname"
        type="text"
        autoComplete="off"
        spellCheck={false}
        placeholder="Your nickname"
        value={nickname}
        onChange={handleChange}
        maxLength={MAX_NICKNAME_LENGTH}
        aria-invalid={hasError}
        aria-describedby="nickname-status"
        className={`mt-6 w-full rounded-xl border-2 bg-white px-5 py-3.5 text-lg font-semibold text-ink placeholder:font-normal placeholder:text-gray-400 focus:outline-none ${
          hasError ? 'border-tile-red' : canJoin ? 'border-brand' : 'border-gray-200 focus:border-brand'
        }`}
      />

      <div className="mt-2 flex items-center justify-between text-sm">
        <p
          id="nickname-status"
          aria-live="polite"
          className={`font-medium ${hasError ? 'text-tile-red' : 'text-tile-green'}`}
        >
          {message?.text}
        </p>
        <p className="text-muted">
          {nickname.length} / {MAX_NICKNAME_LENGTH}
        </p>
      </div>

      <p className="mt-5 mb-2 text-sm font-medium text-ink">Pick your colour</p>
      <ColorPicker selected={colorId} onSelect={setColorId} initial={initial} />

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-ink">Need an idea?</span>
        {nicknameIdeas.map((idea) => (
          <button
            key={idea}
            type="button"
            onClick={() => setNickname(idea)}
            className="rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-sm text-ink transition-colors hover:border-brand hover:text-brand"
          >
            {idea}
          </button>
        ))}
      </div>

      <button
        type="submit"
        disabled={!canJoin}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-base font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-brand"
      >
        Join lobby
        <span aria-hidden="true">→</span>
      </button>
    </form>
  )
}
