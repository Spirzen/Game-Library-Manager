import type { Game, RandomFilters } from './types'

export function filterGamesForRandom(games: Game[], filters: RandomFilters): Game[] {
  const now = Date.now()
  let pool = [...games]

  if (filters.excludeHidden !== false) {
    pool = pool.filter((g) => !g.hidden)
  }
  if (filters.favoritesOnly) {
    pool = pool.filter((g) => g.favorite)
  }
  if (filters.collectionId) {
    pool = pool.filter((g) => g.collectionIds.includes(filters.collectionId!))
  }
  if (filters.status) {
    pool = pool.filter((g) => g.status === filters.status)
  }
  if (filters.minDaysSincePlay && filters.minDaysSincePlay > 0) {
    const cutoff = now - filters.minDaysSincePlay * 86_400_000
    pool = pool.filter((g) => !g.lastPlayedAt || g.lastPlayedAt < cutoff)
  }
  if (filters.excludeRecentHours && filters.excludeRecentHours > 0) {
    const cutoff = now - filters.excludeRecentHours * 3_600_000
    pool = pool.filter((g) => !g.lastPlayedAt || g.lastPlayedAt < cutoff)
  }

  return pool
}
