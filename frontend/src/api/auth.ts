import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { HostAccount, LoginRequest, RegisterRequest } from '../types/auth'
import { apiFetch, isUnauthorized } from './client'
import { hostKeys } from './host'

// The sign-in cookie is HttpOnly, so all we can do is ask the server "who am I?".

const currentHostKey = ['auth', 'me'] as const

const currentHostQuery = queryOptions({
  queryKey: currentHostKey,
  // 401 just means nobody is signed in: return null instead of an error.
  queryFn: async (): Promise<HostAccount | null> => {
    try {
      return await apiFetch<HostAccount>('/api/auth/me')
    } catch (error) {
      if (isUnauthorized(error)) return null
      throw error
    }
  },
  staleTime: 5 * 60 * 1000,
})

export function useCurrentHost() {
  return useQuery(currentHostQuery)
}

// A wrong email or password comes back as a 401 ApiError.
export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: LoginRequest) =>
      apiFetch<HostAccount>('/api/auth/login', { method: 'POST', body: JSON.stringify(request) }),
    onSuccess: (host) => queryClient.setQueryData(currentHostKey, host),
  })
}

// Also signs the new host in. A taken email comes back as a 409 with field "email".
export function useRegister() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: RegisterRequest) =>
      apiFetch<HostAccount>('/api/auth/register', { method: 'POST', body: JSON.stringify(request) }),
    onSuccess: (host) => queryClient.setQueryData(currentHostKey, host),
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch<void>('/api/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      queryClient.setQueryData(currentHostKey, null)
      // Forget the signed-out host's quizzes and games.
      queryClient.removeQueries({ queryKey: hostKeys.all })
    },
  })
}
