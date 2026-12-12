import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Player, PlayerColorId, Room } from '../types/room'
import { apiFetch, isNotFound } from './client'

/** Every query key for rooms lives here, so cache updates and reads always match. */
export const roomKeys = {
  all: ['rooms'] as const,
  detail: (code: string) => [...roomKeys.all, code.toUpperCase()] as const,
}

function roomUrl(code: string): string {
  return `/api/rooms/${encodeURIComponent(code.toUpperCase())}`
}

export function roomQueryOptions(code: string) {
  return queryOptions({
    queryKey: roomKeys.detail(code),
    queryFn: () => apiFetch<Room>(roomUrl(code)),
    // A wrong code won't fix itself: show "Room not found" at once instead of retrying.
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 2,
  })
}

/** GET /api/rooms/{code}. A 404 arrives as an error: check it with isNotFound(error). */
export function useRoom(code: string) {
  return useQuery(roomQueryOptions(code))
}

export interface JoinRoomRequest {
  nickname: string
  colorId: PlayerColorId
}

/** POST /api/rooms/{code}/players: adds you to the room and returns your Player. */
export function useJoinRoom(code: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: JoinRoomRequest) =>
      apiFetch<Player>(`${roomUrl(code)}/players`, {
        method: 'POST',
        body: JSON.stringify(request),
      }),

    onSuccess: (player) => {
      // Put yourself in the cached room right away, so the play page
      // already sees you in the player list when it opens.
      // (The key from queryOptions carries the Room type, so `room` is typed.)
      queryClient.setQueryData(roomQueryOptions(code).queryKey, (room) =>
        room ? { ...room, players: [...room.players, player] } : room,
      )
    },

    // Whatever happened (e.g. someone grabbed the name first), reload the room.
    onSettled: () => queryClient.invalidateQueries({ queryKey: roomKeys.detail(code) }),
  })
}
