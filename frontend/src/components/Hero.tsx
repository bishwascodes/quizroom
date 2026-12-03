import { answerTiles } from '../data/homeContent'
import AnswerShapeTile from './AnswerShapeTile'

export default function Hero() {
  return (
    <div className="text-center">
      <div className="mb-6 flex justify-center gap-2" aria-hidden="true">
        {answerTiles.map((tile) => (
          <AnswerShapeTile
            key={tile.shape}
            shape={tile.shape}
            colorClass={tile.colorClass}
            className={`size-9 rounded-lg ${tile.rotateClass}`}
          />
        ))}
      </div>

      <h1 className="mx-auto max-w-2xl font-display text-4xl leading-[1.05] font-bold tracking-tight text-ink sm:text-6xl">
        Got a code? Jump into the game.
      </h1>

      <p className="mx-auto mt-5 max-w-md text-base text-muted">
        Enter the room code from your host and pick a nickname. No account needed.
      </p>
    </div>
  )
}
