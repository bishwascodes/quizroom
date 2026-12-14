// Same limits as the server. No imports, so the tests can run it with plain Node.

export const ACCOUNT_LIMITS = {
  minName: 2,
  maxName: 40,
  maxEmail: 254,
  minPassword: 8,
  maxPassword: 128,
} as const

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type AccountField = 'displayName' | 'email' | 'password' | 'confirmPassword'

export interface AccountForm {
  displayName: string
  email: string
  password: string
  confirmPassword: string
}

export function checkAccount(form: AccountForm): Partial<Record<AccountField, string>> {
  const problems: Partial<Record<AccountField, string>> = {}
  const name = form.displayName.trim()
  const email = form.email.trim()

  if (name.length < ACCOUNT_LIMITS.minName)
    problems.displayName = `Enter a name of at least ${ACCOUNT_LIMITS.minName} characters.`
  else if (name.length > ACCOUNT_LIMITS.maxName)
    problems.displayName = `Names can be at most ${ACCOUNT_LIMITS.maxName} characters.`

  if (email === '') problems.email = 'Enter your email address.'
  else if (email.length > ACCOUNT_LIMITS.maxEmail || !EMAIL_PATTERN.test(email))
    problems.email = 'Enter a valid email address, like host@example.com.'

  if (form.password.length < ACCOUNT_LIMITS.minPassword)
    problems.password = `Use a password of at least ${ACCOUNT_LIMITS.minPassword} characters.`
  else if (form.password.length > ACCOUNT_LIMITS.maxPassword)
    problems.password = `Passwords can be at most ${ACCOUNT_LIMITS.maxPassword} characters.`

  if (form.confirmPassword !== form.password) problems.confirmPassword = "The passwords don't match."

  return problems
}
