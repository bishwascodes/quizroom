import { useEffect, useId, useRef } from 'react'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  tone?: 'dark' | 'light'
  intent?: 'danger' | 'primary'
  onConfirm: () => void
  onCancel: () => void
}

const tones = {
  dark: {
    dialog: 'border-white/10 bg-night-card text-white',
    message: 'text-white/70',
    cancel: 'text-white/80 hover:bg-white/10',
  },
  light: {
    dialog: 'border-gray-200 bg-white text-ink',
    message: 'text-muted',
    cancel: 'text-ink hover:bg-gray-100',
  },
}

// Native <dialog>: backdrop, Escape-to-close and focus trapping for free.
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Stay',
  tone = 'dark',
  intent = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const styles = tones[tone]

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      onClose={onCancel}
      aria-labelledby={titleId}
      className={`m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border p-6 backdrop:bg-black/60 ${styles.dialog}`}
    >
      <h2 id={titleId} className="font-display text-xl font-bold">
        {title}
      </h2>
      <p className={`mt-2 text-sm ${styles.message}`}>{message}</p>

      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${styles.cancel}`}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`rounded-xl px-4 py-2 text-sm font-semibold text-white ${
            intent === 'danger' ? 'bg-tile-red hover:bg-tile-red/90' : 'bg-brand hover:bg-brand-dark'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
