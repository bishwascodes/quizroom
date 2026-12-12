import type { Player } from '../types/room'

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
