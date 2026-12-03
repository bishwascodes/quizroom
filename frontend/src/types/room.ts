/**
 * lobby       – admin opened the room, players are waiting; new players can join
 * in-progress – admin started the game; joining is closed
 * finished    – game is over
 */
export type RoomStatus = 'lobby' | 'in-progress' | 'finished'

export type PlayerColorId = 'purple' | 'red' | 'blue' | 'amber' | 'green' | 'dark'

export interface Player {
  id: number
  nickname: string
  colorId: PlayerColorId
}

export interface Room {
  code: string
  title: string
  category: string
  hostName: string
  questionCount: number
  secondsPerQuestion: number
  /** Most points a fast, correct answer can earn */
  maxPoints: number
  status: RoomStatus
  players: Player[]
}

export interface PlayerColor {
  id: PlayerColorId
  label: string
  /** Tailwind background class */
  bgClass: string
}
