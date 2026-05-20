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

function normTag(t: string): string {
  return t.trim().toLowerCase()
}

/** Toggle tag on game; adds with original casing if new. */
export function toggleGameTag(tags: string[], raw: string): string[] {
  const tag = raw.trim()
  if (!tag) return tags
  const key = normTag(tag)
  const idx = tags.findIndex((t) => normTag(t) === key)
  if (idx >= 0) return tags.filter((_, i) => i !== idx)
  return [...tags, tag]
}
