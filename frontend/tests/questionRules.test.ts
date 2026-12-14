// npm test: Node runs the TypeScript directly, no build step.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { checkQuestion, emptyDraft, hasProblems, toDraft, toQuestion } from '../src/utils/questionRules.ts'

const valid = { text: 'What is 2 + 2?', options: ['3', '4', '5', '22'], correctIndex: 1 }

describe('questionRules', () => {
  test('a new draft is empty, with four answers and none correct', () => {
    assert.deepEqual(emptyDraft(), { text: '', options: ['', '', '', ''], correctIndex: null })
  })

  test('a complete draft has no problems and becomes a trimmed question', () => {
    const draft = { text: '  What is 2 + 2? ', options: [' 3', '4 ', '5', '22'], correctIndex: 1 }
    assert.equal(hasProblems(checkQuestion(draft)), false)
    assert.deepEqual(toQuestion(draft), valid)
  })

  test('editing an existing question starts from a copy of it', () => {
    const draft = toDraft(valid)
    assert.deepEqual(draft, valid)
    draft.options[0] = 'changed'
    assert.equal(valid.options[0], '3')
  })

  test('reports the empty question, each empty answer, and the missing correct answer', () => {
    const problems = checkQuestion({ text: '   ', options: ['a', '', 'c', ' '], correctIndex: null })
    assert.equal(problems.text, 'Write the question.')
    assert.deepEqual(problems.options, [undefined, 'Fill in this answer.', undefined, 'Fill in this answer.'])
    assert.equal(problems.correct, 'Pick the correct answer.')
    assert.equal(toQuestion({ text: '   ', options: ['a', '', 'c', ' '], correctIndex: null }), null)
  })

  test('enforces the same length limits as importing', () => {
    const long = checkQuestion({ ...valid, text: 'x'.repeat(301), options: ['x'.repeat(121), 'b', 'c', 'd'] })
    assert.ok(long.text)
    assert.ok(long.options[0])
    const atLimit = checkQuestion({ ...valid, text: 'x'.repeat(300), options: ['x'.repeat(120), 'b', 'c', 'd'] })
    assert.equal(hasProblems(atLimit), false)
  })
})
