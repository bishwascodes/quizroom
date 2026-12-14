import type { QuizPacing } from '../types/host'
import { plural } from './format'

interface QuizSettings {
  questionCount: number
  secondsPerQuestion: number
  pacing: QuizPacing
  isRandomized: boolean
}

// "12 questions - 20s each - Randomized"
export function describeSettings(quiz: QuizSettings, { short = false } = {}): string {
  const parts = [
    plural(quiz.questionCount, 'question', 'questions'),
    quiz.pacing === 'timed' ? `${quiz.secondsPerQuestion}s${short ? '' : ' each'}` : 'Host advances',
  ]
  if (quiz.isRandomized) parts.push('Randomized')
  return parts.join(' - ')
}
