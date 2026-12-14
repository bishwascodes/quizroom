import { useEffect, useState } from 'react'

// Counts down to a timestamp, not by ticks, so a slow tab can't drift out of sync.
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
