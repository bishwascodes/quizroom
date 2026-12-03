import type { AnswerTile, NavLink, Step } from '../types/home'
import { answerShapes } from './answerShapes'

// Hardcoded for now — later these links will become React Router routes.

export const headerLinks: NavLink[] = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Scoring', href: '#scoring' },
]

export const adminLoginLink: NavLink = { label: 'Admin login', href: '#admin-login' }

// Same four shapes as the answer buttons, tilted a little for the hero.
const heroRotations = ['-rotate-6', 'rotate-3', '-rotate-3', 'rotate-6']

export const answerTiles: AnswerTile[] = answerShapes.map((tile, index) => ({
  ...tile,
  rotateClass: heroRotations[index],
}))

export const steps: Step[] = [
  {
    number: 1,
    title: 'Enter the code',
    description: 'Your host shares a 6-character room code or a direct link.',
  },
  {
    number: 2,
    title: 'Pick a nickname',
    description: 'Wait in the lobby until the host starts the quiz.',
  },
  {
    number: 3,
    title: 'Answer fast',
    description: 'Correct answers score points — the quicker you are, the more you earn.',
  },
]

export const footerLinks: NavLink[] = [
  { label: 'Join a game', href: '#join' },
  { label: 'Host a quiz', href: '#admin-login' },
  { label: 'How scoring works', href: '#scoring' },
  { label: 'Help', href: '#help' },
]

export const ROOM_CODE_LENGTH = 6
