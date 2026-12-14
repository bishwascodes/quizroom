import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useCurrentHost } from '../../api/auth'
import type { HostAccount } from '../../types/auth'

interface RequireHostProps {
  children: (host: HostAccount) => ReactNode
  tone?: 'light' | 'dark'
}

export default function RequireHost({ children, tone = 'light' }: RequireHostProps) {
  const { data: host, isPending, isError, refetch } = useCurrentHost()
  const screen = `flex min-h-svh flex-col items-center justify-center gap-3 text-sm ${
    tone === 'dark' ? 'bg-night text-white/70' : 'text-muted'
  }`

  if (isPending) {
    return (
      <p role="status" className={screen}>
        Checking your sign-in...
      </p>
    )
  }

  if (isError) {
    return (
      <div className={screen}>
        <p role="alert">Couldn't reach the server.</p>
        <button type="button" onClick={() => refetch()} className="font-semibold text-brand hover:text-brand-dark">
          Try again
        </button>
      </div>
    )
  }

  if (!host) return <Navigate to="/admin/login" replace />
  return children(host)
}
