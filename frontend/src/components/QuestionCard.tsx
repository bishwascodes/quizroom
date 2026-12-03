import CountdownRing from './CountdownRing'

interface QuestionCardProps {
  text: string
  secondsLeft: number
  totalSeconds: number
  /** After you answer, the card fades a little */
  locked: boolean
}

const HURRY_UP_SECONDS = 5

export default function QuestionCard({ text, secondsLeft, totalSeconds, locked }: QuestionCardProps) {
  const hurry = !locked && secondsLeft <= HURRY_UP_SECONDS

  return (
    <section className="flex items-center gap-4 rounded-3xl border border-white/10 bg-night-card px-5 py-5 sm:gap-6 sm:px-8 sm:py-7">
      <div className={locked ? 'opacity-60' : ''}>
        <CountdownRing
          size="sm"
          secondsLeft={secondsLeft}
          totalSeconds={totalSeconds}
          trackClassName="stroke-white/10"
          numberClassName={hurry ? 'text-red-400' : 'text-white'}
        />
      </div>

      <h1
        aria-live="polite"
        className={`font-display text-2xl leading-tight font-bold sm:text-4xl ${locked ? 'text-white/80' : 'text-white'}`}
      >
        {text}
      </h1>
    </section>
  )
}
