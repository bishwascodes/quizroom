import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Player, PlayerColorId, Room } from '../types/room'
import { apiFetch, isNotFound } from './client'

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

export function useRoom(code: string) {
  return useQuery(roomQueryOptions(code))
}

export interface JoinRoomRequest {
  nickname: string
  colorId: PlayerColorId
}

export interface JoinedPlayer extends Player {
  token: string
}

export function useJoinRoom(code: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: JoinRoomRequest) =>
      apiFetch<JoinedPlayer>(`${roomUrl(code)}/players`, {
        method: 'POST',
        body: JSON.stringify(request),
      }),

    onSuccess: (player) => {
      // Add yourself to the cached room now so the play page opens with you listed.
      const { id, nickname, colorId } = player // the token stays out of the shared cache
      queryClient.setQueryData(roomQueryOptions(code).queryKey, (room) =>
        room ? { ...room, players: [...room.players, { id, nickname, colorId }] } : room,
      )
    },

    // Whatever happened (e.g. someone grabbed the name first), reload the room.
    onSettled: () => queryClient.invalidateQueries({ queryKey: roomKeys.detail(code) }),
  })
}

// Lobby only. Frees your nickname for someone else.
export function useLeaveRoom(code: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (token: string) =>
      apiFetch<void>(`${roomUrl(code)}/players/leave`, { method: 'POST', body: JSON.stringify({ token }) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: roomKeys.detail(code) }),
  })
}
