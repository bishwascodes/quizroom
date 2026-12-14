import { CheckIcon, XIcon } from '../icons'

export interface Flash {
  tone: 'success' | 'error'
  message: string
}

const tones = {
  success: 'border-tile-green/30 bg-tile-green/10 text-tile-green',
  error: 'border-tile-red/30 bg-tile-red/10 text-tile-red',
}

export default function FlashBanner({ flash, onDismiss }: { flash: Flash; onDismiss: () => void }) {
  return (
    <div
      role={flash.tone === 'error' ? 'alert' : 'status'}
      className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm ${tones[flash.tone]}`}
    >
      {flash.tone === 'success' ? <CheckIcon className="size-4 shrink-0" /> : <XIcon className="size-4 shrink-0" />}
      <p className="flex-1 text-ink">{flash.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="rounded-md p-1 text-muted hover:bg-black/5 hover:text-ink"
      >
        <XIcon className="size-3.5" />
      </button>
    </div>
  )
}
