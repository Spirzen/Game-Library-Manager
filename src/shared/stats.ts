import type { GameSource, GameStatus, LibraryData, LibraryStats } from './types'

const STATUSES: GameStatus[] = ['backlog', 'playing', 'completed', 'abandoned', 'wishlist']
const SOURCES: GameSource[] = ['manual', 'folder', 'steam', 'epic', 'gog', 'xbox', 'ubisoft']

export function computeLibraryStats(data: LibraryData): LibraryStats {
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<GameStatus, number>
  const bySource = Object.fromEntries(SOURCES.map((s) => [s, 0])) as Record<GameSource, number>

  let totalPlayTimeMinutes = 0
  let totalSessions = 0
  let favorites = 0
  let visible = 0

  for (const g of data.games) {
    byStatus[g.status] = (byStatus[g.status] ?? 0) + 1
    bySource[g.source] = (bySource[g.source] ?? 0) + 1
    totalPlayTimeMinutes += g.playTimeMinutes ?? 0
    totalSessions += g.playSessions ?? 0
    if (g.favorite) favorites++
    if (!g.hidden) visible++
  }

  return {
    total: data.games.length,
    visible,
    byStatus,
    bySource,
    totalPlayTimeMinutes,
    totalSessions,
    favorites
  }
}
