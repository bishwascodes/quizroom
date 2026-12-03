interface RankValueProps {
  rank: number
  /** +1 = moved up one place, -2 = moved down two */
  change: number
}

/** "#3 ▼ 2" */
export default function RankValue({ rank, change }: RankValueProps) {
  return (
    <p className="font-display text-3xl font-bold text-white">
      #{rank}
      {change > 0 && (
        <span className="ml-2 text-sm text-green-400">
          <span aria-hidden="true">▲ </span>
          <span className="sr-only">up </span>
          {change}
        </span>
      )}
      {change < 0 && (
        <span className="ml-2 text-sm text-red-400">
          <span aria-hidden="true">▼ </span>
          <span className="sr-only">down </span>
          {Math.abs(change)}
        </span>
      )}
    </p>
  )
}
