import { MIN_NICKNAME_LENGTH } from '../data/nicknameContent'

export type NicknameStatus =
  | { kind: 'empty' }
  | { kind: 'too-short' }
  | { kind: 'invalid-chars' }
  | { kind: 'taken' }
  | { kind: 'available' }

const ALLOWED_CHARS = /^[A-Za-z0-9 _-]+$/

/** Check a nickname against the rules and the names already in the room. */
export function checkNickname(nickname: string, takenNames: string[]): NicknameStatus {
  const name = nickname.trim()

  if (name.length === 0) return { kind: 'empty' }
  if (!ALLOWED_CHARS.test(name)) return { kind: 'invalid-chars' }
  if (name.length < MIN_NICKNAME_LENGTH) return { kind: 'too-short' }

  const isTaken = takenNames.some((taken) => taken.toLowerCase() === name.toLowerCase())
  if (isTaken) return { kind: 'taken' }

  return { kind: 'available' }
}
