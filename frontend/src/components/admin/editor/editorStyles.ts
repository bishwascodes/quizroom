export const inputClass =
  'w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-ink placeholder:text-gray-400 focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-muted'

export function inputBorder(hasError: boolean): string {
  return hasError
    ? 'border-tile-red focus:border-tile-red focus:ring-tile-red/20'
    : 'border-gray-200 focus:border-brand focus:ring-brand/20'
}
