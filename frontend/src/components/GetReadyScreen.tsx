import { answerShapes } from '../data/answerShapes'
import { useSecondsLeft } from '../hooks/useSecondsLeft'
import type { Room } from '../types/room'
import AnswerShapeTile from './AnswerShapeTile'
import CountdownRing from './CountdownRing'
import GameTopBar from './GameTopBar'

interface GetReadyScreenProps {
  room: Room
  nickname: string
  score: number
  questionNumber: number
  /** Timestamp when the question appears */
  startsAt: number
  totalSeconds: number
}

function Key({ children }: { children: string }) {
  return (
    <kbd className="rounded-md bg-ink/30 px-1.5 py-0.5 font-sans text-xs font-semibold text-white">
      {children}
    </kbd>
  )
}

export default function GetReadyScreen({
  room,
  nickname,
  score,
  questionNumber,
  startsAt,
  totalSeconds,
}: GetReadyScreenProps) {
  const secondsLeft = useSecondsLeft(startsAt, totalSeconds)

  return (
    <div className="flex min-h-svh flex-col bg-brand text-white">
      <GameTopBar
        title={room.title}
        questionNumber={questionNumber}
        questionCount={room.questionCount}
        nickname={nickname}
        score={score}
      />

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
        <p className="text-sm font-bold tracking-[0.2em] text-white/90">GET READY</p>

        <div className="mt-8">
          <CountdownRing secondsLeft={secondsLeft} totalSeconds={totalSeconds} />
        </div>

        <h1 role="status" className="mt-10 font-display text-4xl font-bold sm:text-5xl">
          Question {questionNumber} is coming
        </h1>
        <p className="mt-3 max-w-xl text-white/80">
          {room.secondsPerQuestion} seconds to answer · up to {room.maxPoints.toLocaleString()} points ·
          faster correct answers earn more
        </p>

        <div className="mt-8 flex gap-3" aria-hidden="true">
          {answerShapes.map((tile) => (
            <AnswerShapeTile
              key={tile.shape}
              shape={tile.shape}
              colorClass={tile.colorClass}
              className="size-14 rounded-2xl sm:size-16"
              iconClassName="size-6"
            />
          ))}
        </div>

        {/* Keyboard tip only makes sense on devices with a keyboard */}
        <p className="mt-8 hidden items-center gap-1.5 text-sm text-white/80 sm:flex">
          Tip: press <Key>1</Key> – <Key>4</Key> on your keyboard to answer
        </p>
      </main>
    </div>
  )
}
