interface StatBoxProps {
  value: string | number
  label: string
  variant?: 'compact' | 'tile'
}

const variantClasses = {
  compact: 'rounded-xl bg-white/5 px-3 py-3',
  tile: 'rounded-2xl border border-white/10 bg-night-card px-3 py-4 text-center',
}

export default function StatBox({ value, label, variant = 'compact' }: StatBoxProps) {
  return (
    <div className={variantClasses[variant]}>
      <p className="font-display text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-white/60">{label}</p>
    </div>
  )
}
