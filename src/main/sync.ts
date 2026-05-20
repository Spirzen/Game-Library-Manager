import { v4 as uuidv4 } from 'uuid'
import { getLibrary, saveLibrary } from './store'
import { getSettings, isIntegrationEnabled } from './settings'
import { scanAllSteamGames } from './steam'
import { resolveSteamLibraries } from './steamPaths'
import { findLocalCoverPath } from './covers'
import type { Game, SteamImportResult } from '../shared/types'

export async function syncSteamLibrary(): Promise<SteamImportResult> {
  if (!isIntegrationEnabled('steam')) {
    return { added: [], updated: 0, removed: 0, libraryPaths: [] }
  }

  const settings = getSettings()
  const { allPaths, steamPath } = await resolveSteamLibraries(settings)

  if (allPaths.length === 0) {
    throw new Error(
      'Не найдены папки Steam Library. Укажите путь к Steam и/или папки steamapps в настройках.'
    )
  }

  const { byAppId, libraryPaths, stats } = await scanAllSteamGames(allPaths, steamPath)
  const lib = getLibrary()

  let updated = 0
  let removed = 0
  let matchedExisting = 0

  const steamGames = lib.games.filter((g) => g.steamAppId)
  for (const game of steamGames) {
    const fresh = byAppId.get(game.steamAppId!)
    if (!fresh) {
      lib.games = lib.games.filter((g) => g.id !== game.id)
      removed++
      continue
    }
    let changed = false
    if (game.name !== fresh.name) {
      game.name = fresh.name
      changed = true
    }
    if (game.executablePath !== fresh.executablePath) {
      game.executablePath = fresh.executablePath
      changed = true
    }
    if (game.installDir !== fresh.installDir) {
      game.installDir = fresh.installDir
      const cover = findLocalCoverPath(fresh.installDir)
      if (cover) game.coverPath = cover
      changed = true
    }
    if (changed) updated++
    else matchedExisting++
    byAppId.delete(game.steamAppId!)
  }

  const addedGames: Game[] = []
  for (const fresh of byAppId.values()) {
    const cover = findLocalCoverPath(fresh.installDir)
    const profileId = uuidv4()
    const game: Game = {
      ...fresh,
      status: fresh.status ?? 'backlog',
      launchProfiles: fresh.launchProfiles?.length
        ? fresh.launchProfiles
        : [{ id: profileId, name: 'По умолчанию' }],
      defaultProfileId: profileId,
      coverPath: cover ?? undefined,
      id: uuidv4(),
      addedAt: Date.now()
    }
    lib.games.push(game)
    addedGames.push(game)
  }

  saveLibrary(lib)

  if (stats.scannedManifests > 0 && addedGames.length === 0 && updated === 0 && matchedExisting === 0) {
    throw new Error(
      `Найдено ${stats.scannedManifests} манифестов, но ни одна игра не подошла. Проверьте, что игры установлены (папка steamapps/common).`
    )
  }

  return {
    added: addedGames,
    updated,
    removed,
    libraryPaths,
    steamPath: steamPath ?? undefined,
    scannedManifests: stats.scannedManifests,
    matchedExisting,
    skippedNotInstalled: stats.skippedNotInstalled,
    importedViaSteamProtocol: stats.importedViaSteamProtocol
  }
}
