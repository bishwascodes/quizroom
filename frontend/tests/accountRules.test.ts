// npm test: Node runs the TypeScript directly, no build step.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { checkAccount } from '../src/utils/accountRules.ts'

const valid = { displayName: 'Ana', email: 'ana@example.com', password: 'longenough', confirmPassword: 'longenough' }

describe('checkAccount', () => {
  test('accepts a valid form', () => {
    assert.deepEqual(checkAccount(valid), {})
  })

  test('trims the name and email before checking', () => {
    assert.deepEqual(checkAccount({ ...valid, displayName: '  Ana  ', email: '  ana@example.com ' }), {})
  })

  test('rejects a name that is too short or too long', () => {
    assert.ok(checkAccount({ ...valid, displayName: ' A ' }).displayName)
    assert.ok(checkAccount({ ...valid, displayName: 'x'.repeat(41) }).displayName)
    assert.equal(checkAccount({ ...valid, displayName: 'x'.repeat(40) }).displayName, undefined)
  })

  test('rejects a missing or malformed email', () => {
    assert.equal(checkAccount({ ...valid, email: '' }).email, 'Enter your email address.')
    assert.ok(checkAccount({ ...valid, email: 'ana@example' }).email)
    assert.ok(checkAccount({ ...valid, email: 'ana example@x.com' }).email)
  })

  test('requires 8 to 128 password characters', () => {
    assert.ok(checkAccount({ ...valid, password: 'short', confirmPassword: 'short' }).password)
    const long = 'x'.repeat(129)
    assert.ok(checkAccount({ ...valid, password: long, confirmPassword: long }).password)
    const ok = 'x'.repeat(8)
    assert.equal(checkAccount({ ...valid, password: ok, confirmPassword: ok }).password, undefined)
  })

  test('requires the confirmation to match', () => {
    assert.equal(checkAccount({ ...valid, confirmPassword: 'different' }).confirmPassword, "The passwords don't match.")
  })

  test('reports every problem at once', () => {
    const problems = checkAccount({ displayName: '', email: '', password: '', confirmPassword: 'x' })
    assert.deepEqual(Object.keys(problems).sort(), ['confirmPassword', 'displayName', 'email', 'password'])
  })
})
