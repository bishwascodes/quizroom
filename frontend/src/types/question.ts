/**
 * A question as a player's browser receives it.
 * There is deliberately NO correct answer here — scoring happens on the
 * server, so the answer can't be found in DevTools.
 */
export interface PlayerQuestion {
  id: number
  text: string
  options: string[]
}
