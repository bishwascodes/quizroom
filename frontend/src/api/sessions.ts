import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { HostSession } from '../types/session'
import { apiFetch, isNotFound } from './client'
import { hostKeys } from './host'

export const sessionKeys = {
  detail: (code: string) => [...hostKeys.all, 'sessions', code.toUpperCase()] as const,
}

// Another host's session is also a 404.
export function useHostSession(code: string) {
  return useQuery({
    queryKey: sessionKeys.detail(code),
    queryFn: () => apiFetch<HostSession>(`/api/host/sessions/${encodeURIComponent(code)}`),
    // SignalR keeps it up to date, so no background refetches.
    staleTime: Infinity,
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 2,
  })
}

// The dashboard's quiz cards and games table show session status.
function useRefreshDashboard() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: hostKeys.quizzes(), exact: true })
    void queryClient.invalidateQueries({ queryKey: hostKeys.completedGames() })
  }
}

// 409 if the quiz already has a live session.
export function useCreateSession() {
  const queryClient = useQueryClient()
  const refreshDashboard = useRefreshDashboard()
  return useMutation({
    mutationFn: (quizId: number) => apiFetch<HostSession>(`/api/host/quizzes/${quizId}/sessions`, { method: 'POST' }),
    onSuccess: (session) => queryClient.setQueryData(sessionKeys.detail(session.code), session),
    onSettled: refreshDashboard,
  })
}

// Closes joining. Needs at least one player.
export function useStartSession(code: string) {
  const queryClient = useQueryClient()
  const refreshDashboard = useRefreshDashboard()
  return useMutation({
    mutationFn: () => apiFetch<HostSession>(`/api/host/sessions/${code}/start`, { method: 'POST' }),
    onSuccess: (session) => queryClient.setQueryData(sessionKeys.detail(code), session),
    onSettled: refreshDashboard,
  })
}

// "finish" covers both "Finish quiz" and "End quiz early".
export function useGameAction(code: string, action: 'next' | 'scoreboard' | 'finish') {
  const queryClient = useQueryClient()
  const refreshDashboard = useRefreshDashboard()
  return useMutation({
    mutationFn: () => apiFetch<HostSession>(`/api/host/sessions/${code}/${action}`, { method: 'POST' }),
    onSuccess: (session) => queryClient.setQueryData(sessionKeys.detail(code), session),
    onSettled: () => {
      if (action === 'finish') refreshDashboard()
    },
  })
}

// Deletes a lobby that never started, or finishes a started game.
export function useEndSession(code: string) {
  const refreshDashboard = useRefreshDashboard()
  return useMutation({
    mutationFn: () => apiFetch<void>(`/api/host/sessions/${code}/end`, { method: 'POST' }),
    onSettled: refreshDashboard,
  })
}
