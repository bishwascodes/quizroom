import { useState } from 'react'
import { useFullscreen } from '../../hooks/useFullscreen'
import { CopyIcon, FullscreenIcon } from '../icons'

type CopyState = 'idle' | 'copied' | 'failed'

const smallButton =
  'flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15'

export default function JoinCodePanel({ code }: { code: string }) {
  const [copy, setCopy] = useState<CopyState>('idle')
  const fullscreen = useFullscreen()
  const site = window.location.host
  const joinLink = `${window.location.origin}/join/${code}`

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(joinLink)
      setCopy('copied')
    } catch {
      setCopy('failed')
    }
    setTimeout(() => setCopy('idle'), 2500)
  }

  return (
    <section
      aria-label="How to join"
      className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-night-card px-4 py-10 text-center sm:px-8 sm:py-16"
    >
      <p className="text-white/70">
        Join at <span className="font-semibold text-white">{site}</span> with code
      </p>

      <p className="mt-5 flex gap-1.5 sm:gap-2.5" aria-label={`Room code ${code.split('').join(' ')}`}>
        {code.split('').map((char, index) => (
          <span
            key={index}
            aria-hidden="true"
            className="flex h-16 w-11 items-center justify-center rounded-xl bg-white font-mono text-4xl font-semibold text-ink shadow-lg shadow-black/20 sm:h-24 sm:w-16 sm:text-6xl lg:h-28 lg:w-20 lg:text-7xl"
          >
            {char}
          </span>
        ))}
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={copyLink} className={smallButton}>
          <CopyIcon className="size-3.5" />
          {copy === 'copied' ? 'Copied!' : copy === 'failed' ? "Couldn't copy" : 'Copy join link'}
        </button>
        {fullscreen.supported && (
          <button type="button" onClick={fullscreen.toggle} className={smallButton}>
            <FullscreenIcon className="size-3.5" />
            {fullscreen.isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          </button>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {copy === 'copied' ? 'Join link copied.' : copy === 'failed' ? `Couldn't copy. The link is ${joinLink}` : ''}
      </p>
      {copy === 'failed' && <p className="mt-2 font-mono text-xs break-all text-white/70">{joinLink}</p>}

      <p className="mt-5 text-xs text-white/50">Joining closes as soon as you start the quiz.</p>
    </section>
  )
}
