interface AnswersProgressProps {
  answered: number
  total: number
}

/** Above this many players, one long bar reads better than lots of tiny segments. */
const MAX_SEGMENTS = 16

export default function AnswersProgress({ answered, total }: AnswersProgressProps) {
  return (
    <section className="rounded-2xl border border-white/10 bg-night-card px-5 py-4">
      <div className="flex items-center justify-between text-sm font-semibold text-white">
        <span>Players answered</span>
        <span aria-live="polite">
          {answered} / {total}
        </span>
      </div>

      {total <= MAX_SEGMENTS ? (
        <div className="mt-3 flex gap-1.5" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={`h-2 flex-1 rounded-full transition-colors ${i < answered ? 'bg-violet-400' : 'bg-white/10'}`}
            />
          ))}
        </div>
      ) : (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
          <div
            className="h-full rounded-full bg-violet-400 transition-[width]"
            style={{ width: `${(answered / total) * 100}%` }}
          />
        </div>
      )}
    </section>
  )
}
