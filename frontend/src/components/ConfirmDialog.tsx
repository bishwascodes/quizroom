import { useEffect, useRef } from 'react'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Uses the browser's native <dialog>, which gives us the dark backdrop,
 * Escape-to-close and keeping keyboard focus inside the dialog for free.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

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
      aria-labelledby="confirm-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-white/10 bg-night-card p-6 text-white backdrop:bg-black/60"
    >
      <h2 id="confirm-title" className="font-display text-xl font-bold">
        {title}
      </h2>
      <p className="mt-2 text-sm text-white/70">{message}</p>

      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          className="rounded-xl px-4 py-2 text-sm font-semibold text-white/80 hover:bg-white/10"
        >
          Stay
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-xl bg-tile-red px-4 py-2 text-sm font-semibold text-white hover:bg-tile-red/90"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
