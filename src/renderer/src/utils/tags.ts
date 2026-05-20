import type { Game } from '../../../shared/types'

export function collectAllTags(games: Game[]): string[] {
  const map = new Map<string, string>()
  for (const g of games) {
    for (const tag of g.tags ?? []) {
      const key = tag.trim().toLowerCase()
      if (key && !map.has(key)) map.set(key, tag.trim())
    }
  }
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'ru'))
}

export function gameHasTag(game: Game, tagFilter: string | null): boolean {
  if (!tagFilter) return true
  const q = tagFilter.toLowerCase()
  return (game.tags ?? []).some((t) => t.toLowerCase() === q)
}
