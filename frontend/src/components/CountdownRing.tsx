interface CountdownRingProps {
  secondsLeft: number
  totalSeconds: number
  size?: 'lg' | 'sm'
  trackClassName?: string
  numberClassName?: string
}

const sizes = {
  lg: { box: 'size-56 sm:size-64', number: 'text-8xl sm:text-9xl', stroke: 3 },
  sm: { box: 'size-16 sm:size-20', number: 'text-2xl sm:text-3xl', stroke: 7 },
}

// With "reduce motion" on, the ring steps down once a second instead of animating.
export default function CountdownRing({
  secondsLeft,
  totalSeconds,
  size = 'lg',
  trackClassName = 'stroke-white/25',
  numberClassName = 'text-white',
}: CountdownRingProps) {
  const { box, number, stroke } = sizes[size]
  const radius = 50 - stroke / 2 - 1
  // pathLength="100" lets the ring use 0-100 instead of real pixels.
  const steppedOffset = ((totalSeconds - secondsLeft) / totalSeconds) * 100

  return (
    <div className={`relative shrink-0 ${box}`}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth={stroke} className={trackClassName} />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          className="animate-ring-drain stroke-white motion-reduce:animate-none"
          style={{ animationDuration: `${totalSeconds}s`, strokeDashoffset: steppedOffset }}
        />
      </svg>

      <span
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-center font-display font-bold ${number} ${numberClassName}`}
      >
        {secondsLeft}
      </span>
    </div>
  )
}
