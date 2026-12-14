import { NavLink, Outlet } from 'react-router'
import { useLogout } from '../../api/auth'
import type { HostAccount } from '../../types/auth'
import { initials } from '../../utils/format'
import Logo from '../Logo'
import RequireHost from './RequireHost'

export interface AdminOutletContext {
  host: HostAccount
}

export default function AdminLayout() {
  return <RequireHost>{(host) => <AdminShell host={host} />}</RequireHost>
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-semibold ${isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink'}`

function AdminShell({ host }: { host: HostAccount }) {
  const logout = useLogout()

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-6">
          <Logo />

          <nav aria-label="Host" className="order-last flex w-full items-center gap-1 whitespace-nowrap sm:order-none sm:w-auto">
            <NavLink to="/admin" end className={navLinkClass}>
              My quizzes
            </NavLink>
            <NavLink to="/admin/results" className={navLinkClass}>
              Results
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <span
              title={`${host.displayName} (${host.email})`}
              className="flex size-8 items-center justify-center rounded-full bg-ink text-xs font-bold text-white"
            >
              <span aria-hidden="true">{initials(host.displayName)}</span>
              <span className="sr-only">Signed in as {host.displayName}</span>
            </span>
            <button
              type="button"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
              className="rounded-lg px-2 py-1.5 text-sm whitespace-nowrap text-muted transition-colors hover:text-ink disabled:opacity-60"
            >
              {logout.isPending ? 'Logging out...' : 'Log out'}
            </button>
          </div>
        </div>
      </header>

      {logout.isError && (
        <p role="alert" className="bg-tile-red/10 py-2 text-center text-sm text-tile-red">
          Couldn't log out. Try again.
        </p>
      )}

      <Outlet context={{ host } satisfies AdminOutletContext} />
    </div>
  )
}
