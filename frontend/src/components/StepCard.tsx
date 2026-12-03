import type { Step } from '../types/home'

export default function StepCard({ number, title, description }: Step) {
  return (
    <li className="rounded-2xl border border-gray-200 bg-white p-4">
      <span className="flex size-6 items-center justify-center rounded-md bg-brand-soft text-xs font-semibold text-brand">
        {number}
      </span>
      <h3 className="mt-3 font-medium text-ink">{title}</h3>
      <p className="mt-1 text-sm text-muted">{description}</p>
    </li>
  )
}
