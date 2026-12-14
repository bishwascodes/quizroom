import type { QuizQuestion } from '../types/host'
import { QUESTION_LIMITS } from './parseQuestions.ts'

export interface QuestionDraft {
  text: string
  options: string[]
  correctIndex: number | null // null until the host picks one
}

export interface QuestionProblems {
  text?: string
  options: (string | undefined)[] // by answer position
  correct?: string
}

export function emptyDraft(): QuestionDraft {
  return { text: '', options: Array.from({ length: QUESTION_LIMITS.answers }, () => ''), correctIndex: null }
}

export function toDraft(question: QuizQuestion): QuestionDraft {
  return { text: question.text, options: [...question.options], correctIndex: question.correctIndex }
}

export function checkQuestion(draft: QuestionDraft): QuestionProblems {
  const problems: QuestionProblems = {
    options: draft.options.map((option) => {
      const answer = option.trim()
      if (answer === '') return 'Fill in this answer.'
      if (answer.length > QUESTION_LIMITS.answerLength)
        return `Answers can be at most ${QUESTION_LIMITS.answerLength} characters.`
      return undefined
    }),
  }
  const text = draft.text.trim()
  if (text === '') problems.text = 'Write the question.'
  else if (text.length > QUESTION_LIMITS.questionLength)
    problems.text = `Questions can be at most ${QUESTION_LIMITS.questionLength} characters.`

  if (draft.correctIndex === null) problems.correct = 'Pick the correct answer.'
  return problems
}

export function hasProblems(problems: QuestionProblems): boolean {
  return problems.text !== undefined || problems.correct !== undefined || problems.options.some(Boolean)
}

export function toQuestion(draft: QuestionDraft): QuizQuestion | null {
  if (hasProblems(checkQuestion(draft)) || draft.correctIndex === null) return null
  return { text: draft.text.trim(), options: draft.options.map((o) => o.trim()), correctIndex: draft.correctIndex }
}
