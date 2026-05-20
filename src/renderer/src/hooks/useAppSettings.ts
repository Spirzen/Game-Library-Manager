import { useCallback, useEffect, useState } from 'react'
import type { AppSettings } from '../../../shared/types'
import { DEFAULT_FEATURES, DEFAULT_INTEGRATIONS } from '../../../shared/types'

const fallback: AppSettings = {
  preferSteamProtocol: true,
  discordEnabled: false,
  watchEnabled: true,
  watchSteamLibraries: true,
  steamLibraryPaths: [],
  integrations: { ...DEFAULT_INTEGRATIONS },
  features: { ...DEFAULT_FEATURES }
}

export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(fallback)
  const [loaded, setLoaded] = useState(false)

  const reload = useCallback(async () => {
    const s = await window.api.getSettings()
    setSettings(s)
    setLoaded(true)
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  return { settings, loaded, reload }
}
