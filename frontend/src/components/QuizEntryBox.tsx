import { useEffect, useRef, useState, type ChangeEvent, type SubmitEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ROOM_CODE_LENGTH } from '../data/homeContent'

function cleanCode(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH)
}

function getCodeFromUrl(): string {
  const code = new URLSearchParams(window.location.search).get('code')
  return code ? cleanCode(code) : ''
}

export default function QuizEntryBox() {
  const [roomCode, setRoomCode] = useState<string>(getCodeFromUrl)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const { hash } = useLocation()
  const inputRef = useRef<HTMLInputElement>(null)

  // "/#join" links land here ready to type; focus also scrolls the box into view.
  useEffect(() => {
    if (hash === '#join') inputRef.current?.focus()
  }, [hash])

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setRoomCode(cleanCode(event.target.value))
    setError(null)
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    if (roomCode.length !== ROOM_CODE_LENGTH) {
      setError(`Room codes are ${ROOM_CODE_LENGTH} letters or numbers.`)
      return
    }

    // The nickname page handles "not found" and "already started".
    navigate(`/join/${roomCode}`)
  }

  const hasError = error !== null

  return (
    <form
      id="join"
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-5 shadow-lg shadow-ink/5"
    >
      <label htmlFor="room-code" className="mb-2 block text-xs font-semibold text-ink">
        Room code
      </label>

      <input
        ref={inputRef}
        id="room-code"
        type="text"
        inputMode="text"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="E.G. QZ4K7P"
        value={roomCode}
        onChange={handleChange}
        aria-invalid={hasError}
        aria-describedby={hasError ? 'room-code-error' : undefined}
        className={`w-full rounded-lg border bg-page px-4 py-2.5 text-center font-mono text-2xl font-semibold tracking-[0.3em] text-ink uppercase placeholder:text-gray-400 focus:ring-2 focus:outline-none ${
          hasError
            ? 'border-tile-red focus:ring-tile-red/30'
            : 'border-gray-200 focus:border-brand focus:ring-brand/20'
        }`}
      />

      {hasError && (
        <p id="room-code-error" role="alert" className="mt-2 text-sm text-tile-red">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
      >
        Join game
      </button>

      <p className="mt-3 text-center text-xs text-muted">
        Got a link instead? Just open it - the code is filled in for you.
      </p>
    </form>
  )
}
