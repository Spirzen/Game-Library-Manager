import { v4 as uuidv4 } from 'uuid'
import { getLibrary, saveLibrary } from './store'
import { findLocalCoverPath } from './covers'
import type { Game } from '../shared/types'

export interface StoreImportResult {
  added: Game[]
  skipped: number
}

function storeKey(game: Omit<Game, 'id' | 'addedAt'>): string {
  if (game.steamAppId) return `steam:${game.steamAppId}`
  if (game.epicCatalogItemId) return `epic:${game.epicCatalogItemId}`
  if (game.gogGameId) return `gog:${game.gogGameId}`
  if (game.xboxTitleId) return `xbox:${game.xboxTitleId}`
  if (game.ubisoftInstallId) return `ubisoft:${game.ubisoftInstallId}`
  return `exe:${game.executablePath.toLowerCase()}`
}

export function mergeStoreGames(
  drafts: Omit<Game, 'id' | 'addedAt'>[],
  options?: { updateExisting?: boolean }
): StoreImportResult {
  const lib = getLibrary()
  const existing = new Map<string, Game>()
  for (const g of lib.games) {
    existing.set(storeKey(g), g)
  }

  const added: Game[] = []
  let skipped = 0

  for (const partial of drafts) {
    const key = storeKey(partial)
    const prev = existing.get(key)

    if (prev) {
      if (options?.updateExisting) {
        if (partial.name && prev.name !== partial.name) prev.name = partial.name
        if (partial.executablePath && prev.executablePath !== partial.executablePath) {
          prev.executablePath = partial.executablePath
        }
        if (partial.installDir && prev.installDir !== partial.installDir) {
          prev.installDir = partial.installDir
          const cover = findLocalCoverPath(partial.installDir)
          if (cover) prev.coverPath = cover
        }
        if (partial.source && prev.source !== partial.source) prev.source = partial.source
      }
      skipped++
      continue
    }

    const profileId = uuidv4()
    const game: Game = {
      ...partial,
      launchProfiles: partial.launchProfiles?.length
        ? partial.launchProfiles
        : [{ id: profileId, name: 'По умолчанию' }],
      defaultProfileId: profileId,
      coverPath: partial.coverPath ?? findLocalCoverPath(partial.installDir) ?? undefined,
      id: uuidv4(),
      addedAt: Date.now()
    }
    lib.games.push(game)
    existing.set(key, game)
    added.push(game)
  }

  saveLibrary(lib)
  return { added, skipped }
}
