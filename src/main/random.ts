import { filterGamesForRandom } from '../shared/randomFilters'
import type { Game, RandomFilters } from '../shared/types'

export function pickRandomGame(games: Game[], filters: RandomFilters): Game | null {
  const pool = filterGamesForRandom(games, filters)
  if (!pool.length) return null
  return pool[Math.floor(Math.random() * pool.length)]
}
