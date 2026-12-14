import { Link, useLocation } from 'react-router'
import type { CompletedGame } from '../../types/host'
import { formatDate } from '../../utils/format'

export default function CompletedGamesTable({ games }: { games: CompletedGame[] }) {
  const { pathname } = useLocation()

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-gray-200 text-xs text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold sm:px-5">Quiz</th>
            <th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">Room</th>
            <th scope="col" className="px-4 py-3 font-semibold">Played</th>
            <th scope="col" className="hidden px-4 py-3 font-semibold sm:table-cell">Players</th>
            <th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">Winner</th>
            <th scope="col" className="px-4 py-3 sm:px-5">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {games.map((game) => (
            <tr key={game.code}>
              <th scope="row" className="px-4 py-3 font-semibold text-ink sm:px-5">
                {game.quizTitle}
                {/* winner column is hidden on phones */}
                {game.winner && (
                  <span className="mt-0.5 block text-xs font-normal text-muted md:hidden">
                    Winner: {game.winner.nickname}
                  </span>
                )}
              </th>
              <td className="hidden px-4 py-3 font-mono text-muted md:table-cell">{game.code}</td>
              <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(game.finishedAt)}</td>
              <td className="hidden px-4 py-3 text-muted sm:table-cell">{game.playerCount}</td>
              <td className="hidden px-4 py-3 text-ink md:table-cell">
                {game.winner ? `${game.winner.nickname} - ${game.winner.score.toLocaleString()}` : '-'}
              </td>
              <td className="px-4 py-3 text-right sm:px-5">
                <Link
                  to={`/host/${game.code}`}
                  // so "Back" on the results screen returns to this page
                  state={{ backTo: pathname }}
                  aria-label={`View results of ${game.quizTitle} (${game.code})`}
                  className="text-sm font-semibold whitespace-nowrap text-brand underline underline-offset-2 hover:text-brand-dark"
                >
                  View results
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
