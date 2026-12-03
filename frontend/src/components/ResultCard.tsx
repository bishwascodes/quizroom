import type { ReactNode } from 'react'
import type { QuestionResult, ResultOutcome } from '../types/game'
import type { PlayerQuestion } from '../types/question'
import { formatSeconds } from '../utils/format'
import { CheckIcon, ClockIcon, XIcon } from './icons'

interface ResultCardProps {
  result: QuestionResult
  question: PlayerQuestion
}

const variants: Record<ResultOutcome, { bgClass: string; title: string; icon: ReactNode }> = {
  correct: {
    bgClass: 'bg-tile-green',
    title: 'Correct!',
    icon: <CheckIcon className="size-10 text-tile-green" />,
  },
  incorrect: {
    bgClass: 'bg-tile-red',
    title: 'Not quite',
    icon: <XIcon className="size-10 text-tile-red" />,
  },
  'no-answer': {
    bgClass: 'bg-tile-red',
    title: "Time's up!",
    icon: <ClockIcon className="size-10 text-tile-red" />,
  },
}

function detailText(result: QuestionResult, question: PlayerQuestion): string {
  const picked = result.chosenIndex !== null ? question.options[result.chosenIndex] : ''
  switch (result.outcome) {
    case 'correct':
      return `${picked} · answered in ${formatSeconds(result.responseTimeMs ?? 0)}`
    case 'incorrect':
      return `You picked ${picked}`
    case 'no-answer':
      return 'No answer submitted'
  }
}

/** The big green/red card: Correct! / Not quite / Time's up! */
export default function ResultCard({ result, question }: ResultCardProps) {
  const { bgClass, title, icon } = variants[result.outcome]

  return (
    <section
      role="status"
      className={`flex flex-1 flex-col items-center justify-center rounded-3xl px-6 py-12 text-center text-white ${bgClass}`}
    >
      <span className="flex size-20 items-center justify-center rounded-full bg-white">{icon}</span>
      <h1 className="mt-6 font-display text-5xl font-bold">{title}</h1>
      <p className="mt-5 rounded-full bg-black/20 px-6 py-2 font-display text-3xl font-bold">
        +{result.pointsEarned.toLocaleString()}
      </p>
      <p className="mt-4 text-white/90">{detailText(result, question)}</p>
    </section>
  )
}
