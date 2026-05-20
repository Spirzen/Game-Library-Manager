import chokidar from 'chokidar'
import { getLibrary } from './store'
import { getSettings, isIntegrationEnabled } from './settings'
import { resolveSteamLibraries } from './steamPaths'
import type { BrowserWindow } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc'

let watcher: chokidar.FSWatcher | null = null
let debounceTimer: ReturnType<typeof setTimeout> | null = null
let syncFn: (() => Promise<void>) | null = null

async function collectWatchPaths(): Promise<string[]> {
  const lib = getLibrary()
  const settings = getSettings()
  const paths = new Set<string>(lib.watchPaths ?? [])

  if (settings.watchEnabled && settings.watchSteamLibraries && isIntegrationEnabled('steam')) {
    const { allPaths } = await resolveSteamLibraries(settings)
    allPaths.forEach((p) => paths.add(p))
  }

  return [...paths]
}

export function startLibraryWatcher(
  window: BrowserWindow | null,
  onSync: () => Promise<void>
): void {
  syncFn = onSync
  void restartWatcher(window)
}

export async function restartWatcher(window: BrowserWindow | null): Promise<void> {
  stopWatcher()
  const settings = getSettings()
  if (!settings.watchEnabled) return

  const paths = await collectWatchPaths()
  if (!paths.length) return

  watcher = chokidar.watch(paths, {
    ignored: /[\\/]node_modules[\\/]/,
    depth: 4,
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 800, pollInterval: 100 }
  })

  const schedule = (): void => {
    if (debounceTimer) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(async () => {
      if (syncFn) {
        try {
          await syncFn()
          window?.webContents.send(IPC_CHANNELS.LIBRARY_UPDATED)
        } catch {
          /* sync failed */
        }
      }
    }, 2000)
  }

  watcher.on('add', schedule)
  watcher.on('change', schedule)
  watcher.on('unlink', schedule)
}

export function stopWatcher(): void {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = null
  void watcher?.close()
  watcher = null
}
