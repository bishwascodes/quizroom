import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useEffectEvent, useState } from 'react'
import { sessionKeys } from '../api/sessions'
import type { HostSession } from '../types/session'

export type LiveStatus = 'connecting' | 'live' | 'reconnecting' | 'offline'

export function useSessionUpdates(code: string, onEnded: () => void): LiveStatus {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<LiveStatus>('connecting')
  const handleEnded = useEffectEvent(onEnded)

  useEffect(() => {
    const key = sessionKeys.detail(code)
    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/game')
      .withAutomaticReconnect() // retries after 0, 2, 10 and 30 seconds
      // The screen shows connection trouble; also hides StrictMode's dev-only noise.
      .configureLogging(LogLevel.None)
      .build()

    // Ignore late events from a connection whose effect was already cleaned up.
    let stopped = false
    const report = (next: LiveStatus) => {
      if (!stopped) setStatus(next)
    }

    // Must return nothing: SignalR sends a handler's return value back to the server.
    const save = (session: HostSession) => {
      queryClient.setQueryData(key, session)
    }
    const watch = async () => {
      save(await connection.invoke<HostSession>('WatchSession', code))
      report('live')
    }

    connection.on('SessionUpdated', save)
    connection.on('SessionEnded', () => handleEnded())
    connection.onreconnecting(() => report('reconnecting'))
    connection.onreconnected(() => watch().catch(() => report('offline')))
    connection.onclose(() => report('offline'))

    connection
      .start()
      .then(watch)
      .catch(() => report('offline'))

    return () => {
      stopped = true
      if (connection.state !== HubConnectionState.Disconnected) void connection.stop()
    }
  }, [code, queryClient])

  return status
}
