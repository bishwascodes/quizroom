// Tailwind needs full class names in the source, so they're listed out here.
const known: Record<string, string> = {
  geography: 'bg-tile-blue/10 text-tile-blue',
  science: 'bg-tile-green/10 text-tile-green',
  movies: 'bg-tile-red/10 text-tile-red',
  history: 'bg-tile-amber/10 text-tile-amber',
  programming: 'bg-brand/10 text-brand',
}

// Hash the name so a category always gets the same fallback color.
const fallback = [
  'bg-tile-blue/10 text-tile-blue',
  'bg-tile-green/10 text-tile-green',
  'bg-tile-red/10 text-tile-red',
  'bg-tile-amber/10 text-tile-amber',
  'bg-brand/10 text-brand',
]

function colorFor(category: string): string {
  const key = category.trim().toLowerCase()
  if (known[key]) return known[key]
  const hash = [...key].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  return fallback[hash % fallback.length]
}

export default function CategoryBadge({ category }: { category: string }) {
  return (
    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${colorFor(category)}`}>{category}</span>
  )
}
