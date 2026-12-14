import { useState } from 'react'
import { useCompletedGames } from '../api/host'
import CompletedGamesTable from '../components/admin/CompletedGamesTable'
import { EmptyBox, ErrorBox } from '../components/admin/StatusBoxes'
import { SearchIcon } from '../components/icons'
import { plural } from '../utils/format'

export default function ResultsPage() {
  const games = useCompletedGames()
  const [search, setSearch] = useState('')

  const allGames = games.data ?? []
  const query = search.trim().toLowerCase()
  const visibleGames = allGames.filter(
    (g) => g.quizTitle.toLowerCase().includes(query) || g.code.toLowerCase().includes(query),
  )
  const playerTotal = allGames.reduce((sum, g) => sum + g.playerCount, 0)

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-ink">Results</h1>
          {games.data && (
            <p className="mt-1 text-sm text-muted">
              {plural(allGames.length, 'finished game', 'finished games')} - {plural(playerTotal, 'player', 'players')}{' '}
              in total
            </p>
          )}
        </div>
        <label className="relative block w-full sm:w-64">
          <span className="sr-only">Search results</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by quiz or room code"
            className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-ink placeholder:text-gray-400 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
          />
        </label>
      </div>

      <section aria-label="Finished games" className="mt-6">
        {games.isPending ? (
          <p role="status" className="text-sm text-muted">
            Loading results...
          </p>
        ) : games.isError ? (
          <ErrorBox message="Couldn't load your results." onRetry={() => games.refetch()} />
        ) : allGames.length === 0 ? (
          <EmptyBox>No finished games yet. Results show up here after you host a quiz.</EmptyBox>
        ) : visibleGames.length === 0 ? (
          <EmptyBox>No games match "{search.trim()}".</EmptyBox>
        ) : (
          <CompletedGamesTable games={visibleGames} />
        )}
      </section>
    </main>
  )
}
