import { tileColors } from '../data/colors'

/** The 4 coloured squares, without the "Quizroom" text. */
export default function LogoMark() {
  return (
    <span className="grid grid-cols-2 gap-0.5" aria-hidden="true">
      <span className={`size-2.5 rounded-[3px] ${tileColors.red}`} />
      <span className={`size-2.5 rounded-[3px] ${tileColors.blue}`} />
      <span className={`size-2.5 rounded-[3px] ${tileColors.amber}`} />
      <span className={`size-2.5 rounded-[3px] ${tileColors.green}`} />
    </span>
  )
}
