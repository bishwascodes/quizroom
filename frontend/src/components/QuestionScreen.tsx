import { useEffect } from 'react'
import { answerShapes } from '../data/answerShapes'
import { useSecondsLeft } from '../hooks/useSecondsLeft'
import type { QuestionPhase } from '../types/game'
import type { Room } from '../types/room'
import AnswerButton, { type AnswerButtonState } from './AnswerButton'
import AnswersProgress from './AnswersProgress'
import GameTopBar from './GameTopBar'
import LockedInPanel from './LockedInPanel'
import QuestionCard from './QuestionCard'

interface QuestionScreenProps {
  room: Room
  nickname: string
  score: number
  phase: QuestionPhase
  onAnswer: (index: number) => void
}

export default function QuestionScreen({ room, nickname, score, phase, onAnswer }: QuestionScreenProps) {
  const { question, myAnswer } = phase
  const secondsLeft = useSecondsLeft(phase.endsAt, phase.timeLimitSeconds)
  const locked = myAnswer !== null
  const timeUp = secondsLeft === 0
  const canAnswer = !locked && !timeUp
  const optionCount = question.options.length

  // Keys 1–4 pick an answer.
  useEffect(() => {
    if (!canAnswer) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      const number = Number(event.key)
      if (Number.isInteger(number) && number >= 1 && number <= optionCount) {
        onAnswer(number - 1)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [canAnswer, optionCount, onAnswer])

  function buttonState(index: number): AnswerButtonState {
    if (myAnswer?.index === index) return 'chosen'
    return canAnswer ? 'open' : 'dimmed'
  }

  return (
    <div className="flex min-h-svh flex-col bg-night text-white">
      <GameTopBar
        variant="dark"
        title={room.title}
        questionNumber={phase.questionNumber}
        questionCount={room.questionCount}
        nickname={nickname}
        score={score}
      />

      <main
        className={`mx-auto grid w-full max-w-5xl flex-1 gap-4 px-4 pb-6 sm:px-6 ${
          locked ? 'lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-6' : ''
        }`}
      >
        <div className="flex flex-col gap-4">
          <QuestionCard
            text={question.text}
            secondsLeft={secondsLeft}
            totalSeconds={phase.timeLimitSeconds}
            locked={locked}
          />

          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            {question.options.map((option, index) => (
              <AnswerButton
                key={index}
                index={index}
                text={option}
                shape={answerShapes[index].shape}
                colorClass={answerShapes[index].colorClass}
                state={buttonState(index)}
                onChoose={onAnswer}
              />
            ))}
          </div>

          {!locked && (
            <p className="text-center text-sm text-white/50">
              {timeUp
                ? "Time's up!"
                : 'Click an answer or press 1–4 · Your choice locks in right away'}
            </p>
          )}
        </div>

        {locked && (
          // On phones this panel goes first so you immediately see your answer is in.
          <aside className="order-first flex flex-col gap-4 lg:order-none">
            <LockedInPanel
              chosenText={question.options[myAnswer.index]}
              timeMs={myAnswer.timeMs}
              colorClass={answerShapes[myAnswer.index].colorClass}
            />
            <AnswersProgress answered={phase.answeredCount} total={phase.playerCount} />
          </aside>
        )}
      </main>
    </div>
  )
}
