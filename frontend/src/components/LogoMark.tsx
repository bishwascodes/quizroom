import { tileColors } from '../data/colors'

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
