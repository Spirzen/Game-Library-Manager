import { scanEpicInstalled } from './epic'
import { scanGogInstalled } from './gog'
import { scanXboxInstalled } from './xbox'
import { scanUbisoftInstalled } from './ubisoft'
import { mergeStoreGames } from './storeImport'
import { syncSteamLibrary } from './sync'
import { getSettings } from './settings'
import type { StoreImportResult, SyncAllResult } from '../shared/types'

const emptyStore = (): StoreImportResult => ({ added: [], skipped: 0 })

export async function syncAllLibraries(): Promise<SyncAllResult> {
  const { integrations } = getSettings()

  let steam = null
  let steamError: string | undefined
  if (integrations.steam) {
    try {
      steam = await syncSteamLibrary()
    } catch (e) {
      steamError = e instanceof Error ? e.message : 'Steam недоступен'
    }
  }

  const epic = integrations.epic
    ? mergeStoreGames(await scanEpicInstalled())
    : emptyStore()
  const gog = integrations.gog ? mergeStoreGames(await scanGogInstalled()) : emptyStore()
  const xbox = integrations.xbox ? mergeStoreGames(await scanXboxInstalled()) : emptyStore()
  const ubisoft = integrations.ubisoft
    ? mergeStoreGames(await scanUbisoftInstalled())
    : emptyStore()

  return { steam, steamError, epic, gog, xbox, ubisoft }
}
