import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CompletedGame, HostQuiz, QuizDetail, SaveQuizRequest } from '../types/host'
import { apiFetch, isNotFound } from './client'

export const hostKeys = {
  all: ['host'] as const,
  quizzes: () => [...hostKeys.all, 'quizzes'] as const,
  quiz: (id: number) => [...hostKeys.quizzes(), id] as const,
  completedGames: () => [...hostKeys.all, 'games', 'finished'] as const,
}

export function useMyQuizzes() {
  return useQuery({
    queryKey: hostKeys.quizzes(),
    queryFn: () => apiFetch<HostQuiz[]>('/api/host/quizzes'),
  })
}

export function useQuiz(id: number) {
  return useQuery({
    queryKey: hostKeys.quiz(id),
    queryFn: () => apiFetch<QuizDetail>(`/api/host/quizzes/${id}`),
    // Fresh on every open, but never refetched while the host is typing.
    staleTime: Infinity,
    gcTime: 0,
    // A missing (or deleted) quiz won't come back: say so at once instead of retrying.
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 2,
  })
}

// Includes games of deleted quizzes.
export function useCompletedGames() {
  return useQuery({
    queryKey: hostKeys.completedGames(),
    queryFn: () => apiFetch<CompletedGame[]>('/api/host/games?status=finished'),
  })
}

// A name clash comes back with field "title".
export function useCreateQuiz() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (quiz: SaveQuizRequest) =>
      apiFetch<QuizDetail>('/api/host/quizzes', { method: 'POST', body: JSON.stringify(quiz) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: hostKeys.quizzes(), exact: true }),
  })
}

export function useUpdateQuiz(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (quiz: SaveQuizRequest) =>
      apiFetch<QuizDetail>(`/api/host/quizzes/${id}`, { method: 'PUT', body: JSON.stringify(quiz) }),
    onSuccess: (saved) => {
      queryClient.setQueryData(hostKeys.quiz(id), saved)
      void queryClient.invalidateQueries({ queryKey: hostKeys.quizzes(), exact: true })
    },
  })
}

// Soft delete, so past games stay. A quiz with a live session gets a 409.
export function useDeleteQuiz() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (quiz: { id: number; title: string }) =>
      apiFetch<void>(`/api/host/quizzes/${quiz.id}`, { method: 'DELETE' }),
    onSuccess: (_, quiz) => {
      // Remove it from the list right away, then refetch to be sure.
      queryClient.setQueryData<HostQuiz[]>(hostKeys.quizzes(), (quizzes) =>
        quizzes?.filter((q) => q.id !== quiz.id),
      )
      queryClient.removeQueries({ queryKey: hostKeys.quiz(quiz.id) })
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: hostKeys.quizzes(), exact: true }),
  })
}
