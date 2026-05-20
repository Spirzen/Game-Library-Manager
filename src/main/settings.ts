import ElectronStore from 'electron-store'
import type { AppSettings } from '../shared/types'
import { DEFAULT_FEATURES, DEFAULT_INTEGRATIONS } from '../shared/types'

const Store =
  typeof ElectronStore === 'function'
    ? ElectronStore
    : (ElectronStore as { default: typeof ElectronStore }).default

const defaultSettings: AppSettings = {
  preferSteamProtocol: true,
  discordEnabled: false,
  watchEnabled: true,
  watchSteamLibraries: false,
  steamLibraryPaths: [],
  integrations: { ...DEFAULT_INTEGRATIONS },
  features: { ...DEFAULT_FEATURES }
}

const settingsStore = new Store<{ settings: AppSettings }>({
  name: 'game-library-settings',
  defaults: { settings: defaultSettings }
})

function migrateSettings(raw: Partial<AppSettings>): AppSettings {
  const integrations = {
    ...DEFAULT_INTEGRATIONS,
    ...(raw.integrations ?? {})
  }
  const features = {
    ...DEFAULT_FEATURES,
    ...(raw.features ?? {}),
    pruneMissingSteamGames:
      raw.features?.pruneMissingSteamGames ?? DEFAULT_FEATURES.pruneMissingSteamGames,
    fastSteamImport: raw.features?.fastSteamImport ?? DEFAULT_FEATURES.fastSteamImport
  }

  if (raw.discordEnabled && !raw.features?.discordRpc) {
    features.discordRpc = true
  }

  return {
    ...defaultSettings,
    ...raw,
    steamLibraryPaths: raw.steamLibraryPaths ?? [],
    integrations,
    features,
    discordEnabled: raw.discordEnabled ?? features.discordRpc ?? false
  }
}

export function getSettings(): AppSettings {
  const raw = settingsStore.get('settings', defaultSettings) as Partial<AppSettings>
  return migrateSettings(raw)
}

export function saveSettings(settings: AppSettings): void {
  const merged = migrateSettings(settings)
  if (merged.features.discordRpc) merged.discordEnabled = true
  settingsStore.set('settings', merged)
}

export function isIntegrationEnabled(store: keyof AppSettings['integrations']): boolean {
  return getSettings().integrations[store] !== false
}
