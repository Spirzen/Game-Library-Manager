import { v4 as uuidv4 } from 'uuid'
import { getLibrary, saveLibrary } from './store'
import { getSettings, isIntegrationEnabled, saveSettings } from './settings'
import { scanAllSteamGames } from './steam'
import { resolveSteamLibraries } from './steamPaths'
import type { Game, SteamImportResult } from '../shared/types'

export async function syncSteamLibrary(): Promise<SteamImportResult> {
  if (!isIntegrationEnabled('steam')) {
    throw new Error('Импорт Steam отключён в настройках → Магазины')
  }

  const settings = getSettings()
  const { allPaths, steamPath } = await resolveSteamLibraries(settings)

  if (allPaths.length === 0) {
    throw new Error(
      'Не найдены папки steamapps. В настройках → Steam добавьте пути как в Randomizer, например F:\\SteamLibrary\\steamapps'
    )
  }

  if ((settings.steamLibraryPaths ?? []).length === 0 && allPaths.length > 0) {
    saveSettings({ ...settings, steamLibraryPaths: allPaths })
  }

  const fastImport = settings.features?.fastSteamImport !== false
  const { byAppId, libraryPaths, stats } = await scanAllSteamGames(allPaths, steamPath, {
    fastImport
  })
  const lib = getLibrary()

  let updated = 0
  let removed = 0
  let matchedExisting = 0

  const pruneMissing = settings.features?.pruneMissingSteamGames === true
  const steamGames = lib.games.filter((g) => g.steamAppId)

  for (const game of steamGames) {
    const fresh = byAppId.get(game.steamAppId!)
    if (!fresh) {
      if (pruneMissing) {
        lib.games = lib.games.filter((g) => g.id !== game.id)
        removed++
      }
      continue
    }
    let changed = false
    if (game.name !== fresh.name) {
      game.name = fresh.name
      changed = true
    }
    if (game.installDir !== fresh.installDir && fresh.installDir) {
      game.installDir = fresh.installDir
      changed = true
    }
    if (!game.launchProfiles?.some((p) => p.useSteamLaunch)) {
      game.launchProfiles = fresh.launchProfiles
      game.defaultProfileId = fresh.defaultProfileId
      changed = true
    }
    if (changed) updated++
    else matchedExisting++
    byAppId.delete(game.steamAppId!)
  }

  const addedGames: Game[] = []
  for (const fresh of byAppId.values()) {
    const game: Game = {
      ...fresh,
      status: fresh.status ?? 'backlog',
      launchProfiles: fresh.launchProfiles?.length
        ? fresh.launchProfiles
        : [{ id: uuidv4(), name: 'Steam', useSteamLaunch: true }],
      defaultProfileId: fresh.defaultProfileId ?? fresh.launchProfiles[0]?.id,
      id: uuidv4(),
      addedAt: Date.now()
    }
    lib.games.push(game)
    addedGames.push(game)
  }

  saveLibrary(lib)

  const foundInScan = matchedExisting + addedGames.length

  if (stats.scannedManifests === 0 && libraryPaths.length > 0) {
    throw new Error(
      `В ${libraryPaths.length} папках нет appmanifest_*.acf. Укажите именно каталоги steamapps.`
    )
  }

  if (stats.scannedManifests > 0 && foundInScan === 0) {
    throw new Error(
      `Прочитано ${stats.scannedManifests} манифестов, но 0 игр (все с StateFlags=0 / не установлены).`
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
    importedViaSteamProtocol: stats.importedViaSteamProtocol,
    foundInScan
  }
}
