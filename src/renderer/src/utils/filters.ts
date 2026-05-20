import type { Game, GameSource, GameStatus } from '../../../shared/types'

/** Фильтр «магазин / источник» в панели библиотеки */
export type LibrarySourceFilter = GameSource | 'own' | ''

export function gameMatchesSourceFilter(game: Game, filter: LibrarySourceFilter | null): boolean {
  if (!filter) return true
  if (filter === 'own') return game.source === 'manual' || game.source === 'folder'
  return game.source === filter
}

export function gameMatchesCollectionFilter(game: Game, collectionId: string | null): boolean {
  if (!collectionId) return true
  return game.collectionIds.includes(collectionId)
}

export function gameMatchesStatusFilter(game: Game, status: GameStatus | null): boolean {
  if (!status) return true
  return game.status === status
}
