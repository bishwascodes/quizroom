/**
 * Points for a CORRECT answer (wrong answers always get 0).
 * Instant answer → maxPoints, answer on the last moment → half of maxPoints.
 *
 *   points = round(maxPoints × (1 − (responseTime / timeLimit) / 2))
 *
 * This belongs on the server (C#) in the real app; it lives here while the server is mocked.
 */
export function calculatePoints(responseTimeMs: number, timeLimitMs: number, maxPoints: number): number {
  const fractionUsed = Math.min(Math.max(responseTimeMs / timeLimitMs, 0), 1)
  return Math.round(maxPoints * (1 - fractionUsed / 2))
}
