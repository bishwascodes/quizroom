import type { QuizQuestion } from '../types/host'

// Blocks split by blank lines: the question, then 4 answers, * before the correct one.

// Only type imports, so the tests can run this file with plain Node.

// Same limits as the server.
export const QUESTION_LIMITS = {
  answers: 4,
  questionLength: 300,
  answerLength: 120,
  maxQuestions: 100,
} as const

export interface ParseProblem {
  question: number // 1-based
  line: number // 1-based
  message: string
}

export interface ParseResult {
  questions: QuizQuestion[] // only the blocks with no problems
  problems: ParseProblem[]
  blockCount: number
  invalidCount: number
}

interface Line {
  number: number
  text: string
}

function splitIntoBlocks(text: string): Line[][] {
  const blocks: Line[][] = []
  let current: Line[] = []
  text.split(/\r\n|\r|\n/).forEach((raw, index) => {
    const line = raw.trim()
    if (line === '') {
      if (current.length > 0) blocks.push(current)
      current = []
    } else {
      current.push({ number: index + 1, text: line })
    }
  })
  if (current.length > 0) blocks.push(current)
  return blocks
}

function parseBlock(block: Line[], questionNumber: number) {
  const problems: ParseProblem[] = []
  const report = (line: number, message: string) =>
    problems.push({ question: questionNumber, line, message: `Question ${questionNumber}, line ${line}: ${message}` })

  const [first, ...answerLines] = block
  if (first.text.startsWith('*')) {
    report(first.number, "the first line is the question, so it can't be marked with *.")
  }
  if (first.text.length > QUESTION_LIMITS.questionLength) {
    report(first.number, `the question is longer than ${QUESTION_LIMITS.questionLength} characters.`)
  }

  if (answerLines.length !== QUESTION_LIMITS.answers) {
    const found = answerLines.length === 1 ? '1 answer' : `${answerLines.length} answers`
    report(first.number, `needs exactly ${QUESTION_LIMITS.answers} answers, found ${found}.`)
  }

  const options: string[] = []
  let correctIndex = -1
  answerLines.forEach((line, index) => {
    const marked = line.text.startsWith('*')
    const answer = marked ? line.text.slice(1).trim() : line.text
    if (marked) {
      if (correctIndex === -1) correctIndex = index
      else report(line.number, 'only one answer can be marked with *.')
    }
    if (answer === '') report(line.number, 'the answer is empty.')
    else if (answer.length > QUESTION_LIMITS.answerLength) {
      report(line.number, `the answer is longer than ${QUESTION_LIMITS.answerLength} characters.`)
    }
    options.push(answer)
  })

  if (answerLines.length > 0 && correctIndex === -1) {
    report(first.number, 'mark the correct answer with *.')
  }

  const question: QuizQuestion = { text: first.text, options, correctIndex }
  return { question, problems }
}

export function parseQuestions(text: string): ParseResult {
  const result: ParseResult = { questions: [], problems: [], blockCount: 0, invalidCount: 0 }
  splitIntoBlocks(text).forEach((block, index) => {
    const { question, problems } = parseBlock(block, index + 1)
    result.blockCount++
    if (problems.length > 0) {
      result.invalidCount++
      result.problems.push(...problems)
    } else {
      result.questions.push(question)
    }
  })
  return result
}
