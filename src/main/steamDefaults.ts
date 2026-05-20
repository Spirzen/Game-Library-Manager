import { getSettings, saveSettings } from './settings'
import { resolveSteamLibraries } from './steamPaths'

/** Заполняет steamLibraryPaths из VDF/дисков, если список пуст (редактируемый в настройках). */
export async function ensureDefaultSteamLibraryPaths(): Promise<void> {
  const settings = getSettings()
  if ((settings.steamLibraryPaths ?? []).length > 0) return

  const { allPaths } = await resolveSteamLibraries(settings)
  if (allPaths.length === 0) return

  saveSettings({ ...settings, steamLibraryPaths: allPaths })
}
