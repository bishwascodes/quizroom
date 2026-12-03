import type { Player, Room } from '../types/room'

// Hardcoded rooms for now. Later findRoom() becomes an API call to the
// ASP.NET backend (via TanStack Query).
//   QZ4K7P – lobby (joinable)
//   STRT42 – game already started
//   DONE99 – game finished

const mockRooms: Room[] = [
  {
    code: 'QZ4K7P',
    title: 'World Capitals',
    category: 'Geography',
    hostName: 'Bishwas',
    questionCount: 12,
    secondsPerQuestion: 20,
    maxPoints: 1000,
    status: 'lobby',
    players: [
      { id: 1, nickname: 'QuizWhiz', colorId: 'blue' },
      { id: 2, nickname: 'Bishwas', colorId: 'red' },
      { id: 3, nickname: 'MapleMoose', colorId: 'green' },
      { id: 4, nickname: 'Kiwi', colorId: 'amber' },
      { id: 5, nickname: 'ByteSize', colorId: 'blue' },
      { id: 6, nickname: 'LunaTic', colorId: 'red' },
      { id: 7, nickname: 'Captain Q', colorId: 'green' },
    ],
  },
  {
    code: 'STRT42',
    title: 'Space Science',
    category: 'Science',
    hostName: 'Bishwas',
    questionCount: 10,
    secondsPerQuestion: 15,
    maxPoints: 1000,
    status: 'in-progress',
    players: [
      { id: 1, nickname: 'Orbit', colorId: 'blue' },
      { id: 2, nickname: 'Comet', colorId: 'amber' },
    ],
  },
  {
    code: 'DONE99',
    title: '90s Movies',
    category: 'Entertainment',
    hostName: 'Bishwas',
    questionCount: 8,
    secondsPerQuestion: 20,
    maxPoints: 1000,
    status: 'finished',
    players: [{ id: 1, nickname: 'PopcornPal', colorId: 'red' }],
  },
]

export function findRoom(code: string): Room | undefined {
  return mockRooms.find((room) => room.code === code.toUpperCase())
}

/**
 * Pretend players who "join" while you wait in the lobby.
 * Only used by MockGameServer until SignalR sends real join events.
 */
export const mockLatePlayers: Player[] = [
  { id: 101, nickname: 'TriviaTiger', colorId: 'amber' },
  { id: 102, nickname: 'PixelPuffin', colorId: 'purple' },
  { id: 103, nickname: 'NeonNarwhal', colorId: 'blue' },
  { id: 104, nickname: 'CosmoCat', colorId: 'green' },
]
