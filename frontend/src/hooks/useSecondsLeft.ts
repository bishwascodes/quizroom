import { useEffect, useState } from 'react'

/**
 * Whole seconds left until `deadline` (a timestamp in ms), updated 4× a second.
 * Counting down to a timestamp (instead of "subtract 1 every second") keeps
 * every player's timer in sync, even if a tab was slow for a moment.
 */
export function useSecondsLeft(deadline: number, totalSeconds: number): number {
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds)

  useEffect(() => {
    function update() {
      const remaining = Math.ceil((deadline - Date.now()) / 1000)
      setSecondsLeft(Math.min(totalSeconds, Math.max(0, remaining)))
    }
    const timer = setInterval(update, 250)
    return () => clearInterval(timer)
  }, [deadline, totalSeconds])

  return secondsLeft
}
