// npm test: Node runs the TypeScript directly, no build step.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { parseQuestions } from '../src/utils/parseQuestions.ts'

const capitals = `What is the capital of France?
Berlin
*Paris
Madrid
Rome`

describe('parseQuestions', () => {
  test('reads a question with the marked answer', () => {
    const result = parseQuestions(capitals)
    assert.deepEqual(result.questions, [
      { text: 'What is the capital of France?', options: ['Berlin', 'Paris', 'Madrid', 'Rome'], correctIndex: 1 },
    ])
    assert.deepEqual(result.problems, [])
    assert.equal(result.blockCount, 1)
    assert.equal(result.invalidCount, 0)
  })

  test('splits questions on blank lines, including extra blank and whitespace-only lines', () => {
    const text = `\n\n${capitals}\n   \n\n2 + 2 = ?\n*4\n3\n5\n22\n\n`
    const result = parseQuestions(text)
    assert.equal(result.questions.length, 2)
    assert.equal(result.questions[1].correctIndex, 0)
  })

  test('accepts Windows line endings and trims spaces, including after the *', () => {
    const result = parseQuestions('  Q?  \r\n A \r\n*  B\r\nC\r\nD')
    assert.deepEqual(result.questions[0], { text: 'Q?', options: ['A', 'B', 'C', 'D'], correctIndex: 1 })
  })

  test('reports the wrong number of answers on the question line', () => {
    const result = parseQuestions(`${capitals}\n\nToo few?\n*A\nB\nC`)
    assert.equal(result.questions.length, 1)
    assert.equal(result.invalidCount, 1)
    assert.deepEqual(
      result.problems.map((p) => p.message),
      ['Question 2, line 7: needs exactly 4 answers, found 3 answers.'],
    )
  })

  test('a question with no answers says so once', () => {
    const result = parseQuestions('Lonely question?')
    assert.deepEqual(
      result.problems.map((p) => p.message),
      ['Question 1, line 1: needs exactly 4 answers, found 0 answers.'],
    )
  })

  test('reports a missing mark', () => {
    const result = parseQuestions('Q?\nA\nB\nC\nD')
    assert.deepEqual(result.problems.map((p) => p.message), ['Question 1, line 1: mark the correct answer with *.'])
  })

  test('reports a second mark on its own line', () => {
    const result = parseQuestions('Q?\n*A\nB\n*C\nD')
    assert.deepEqual(result.problems.map((p) => p.message), [
      'Question 1, line 4: only one answer can be marked with *.',
    ])
    assert.equal(result.questions.length, 0)
  })

  test('reports an empty answer (a lone *)', () => {
    const result = parseQuestions('Q?\n*\nB\nC\nD')
    assert.deepEqual(result.problems.map((p) => p.message), ['Question 1, line 2: the answer is empty.'])
  })

  test('reports a marked question line', () => {
    const result = parseQuestions('*Q?\n*A\nB\nC\nD')
    assert.equal(result.problems[0].message, "Question 1, line 1: the first line is the question, so it can't be marked with *.")
  })

  test('reports text that is too long', () => {
    const long = 'x'.repeat(121)
    const result = parseQuestions(`${'q'.repeat(301)}\n*A\n${long}\nC\nD`)
    assert.deepEqual(result.problems.map((p) => p.message), [
      'Question 1, line 1: the question is longer than 300 characters.',
      'Question 1, line 3: the answer is longer than 120 characters.',
    ])
  })

  test('lists every problem in a block, and counts the block once', () => {
    const result = parseQuestions('Q?\nA\n\nOK?\n*A\nB\nC\nD\n\nBad?\n*A\n*B\nC\nD\nE')
    assert.equal(result.blockCount, 3)
    assert.equal(result.invalidCount, 2)
    assert.equal(result.questions.length, 1)
    assert.deepEqual(result.problems.map((p) => [p.question, p.line]), [
      [1, 1],
      [1, 1],
      [3, 10],
      [3, 12],
    ])
  })

  test('empty text has nothing in it', () => {
    assert.deepEqual(parseQuestions('  \n\n '), { questions: [], problems: [], blockCount: 0, invalidCount: 0 })
  })
})
