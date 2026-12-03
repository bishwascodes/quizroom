import type { PlayerColorId } from '../types/room'
import PlayerAvatar from './PlayerAvatar'

interface YouCardProps {
  nickname: string
  colorId: PlayerColorId
}

export default function YouCard({ nickname, colorId }: YouCardProps) {
  return (
    <section className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-night-card px-6 py-12 text-center">
      {/* Avatar inside a soft circle and a dashed ring */}
      <div className="flex size-44 items-center justify-center rounded-full border-2 border-dashed border-white/15">
        <div className="flex size-36 items-center justify-center rounded-full bg-white/5">
          <PlayerAvatar nickname={nickname} colorId={colorId} size="lg" />
        </div>
      </div>

      <h1 className="mt-8 font-display text-3xl font-bold break-all text-white sm:text-4xl">
        You’re in, {nickname}!
      </h1>
      <p className="mt-3 max-w-xs text-white/60">
        See your name on the big screen? Sit tight — the host will start soon.
      </p>

      <p
        role="status"
        className="mt-6 flex items-center gap-3 rounded-full bg-night-chip px-4 py-2 text-sm font-semibold text-white"
      >
        <span className="flex gap-1" aria-hidden="true">
          <span className="size-2 animate-bounce rounded-full bg-violet-400" />
          <span className="size-2 animate-bounce rounded-full bg-violet-400/80 [animation-delay:150ms]" />
          <span className="size-2 animate-bounce rounded-full bg-violet-400/60 [animation-delay:300ms]" />
        </span>
        Waiting for the host to start
      </p>
    </section>
  )
}
