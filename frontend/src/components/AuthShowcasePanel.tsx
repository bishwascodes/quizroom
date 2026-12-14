import { tileColors } from '../data/colors'
import Logo from './Logo'

const sampleAnswers = [
  { label: 'Sydney', colorClass: tileColors.red },
  { label: 'Canberra', colorClass: tileColors.blue },
  { label: 'Melbourne', colorClass: tileColors.amber },
  { label: 'Perth', colorClass: tileColors.green },
]

export default function AuthShowcasePanel() {
  return (
    <aside className="hidden flex-col bg-night px-10 py-10 text-white lg:flex xl:px-16">
      <Logo tone="light" />

      <div className="my-auto max-w-md py-10">
        <div aria-hidden="true" className="rounded-2xl border border-white/10 bg-night-card p-5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-violet-300">Question 4 of 12</span>
            <span className="font-semibold">14s</span>
          </div>
          <p className="mt-2 font-display text-lg font-semibold">What is the capital of Australia?</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {sampleAnswers.map((answer) => (
              <span key={answer.label} className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${answer.colorClass}`}>
                {answer.label}
              </span>
            ))}
          </div>
        </div>

        <h2 className="mt-8 font-display text-4xl leading-tight font-bold">
          Build a quiz. Share a code. Watch the room light up.
        </h2>
        <p className="mt-4 text-violet-200/80">
          Import questions from plain text, host live sessions, and keep every game's results.
        </p>
      </div>

      <p className="text-xs text-violet-200/70">Players don't need an account - only hosts sign in.</p>
    </aside>
  )
}
