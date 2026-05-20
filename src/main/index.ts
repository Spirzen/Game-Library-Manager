import { app, BrowserWindow, ipcMain, dialog, globalShortcut } from 'electron'
import { join } from 'path'
import { v4 as uuidv4 } from 'uuid'
import {
  getLibrary,
  saveLibrary,
  getTodayQueue,
  addToTodayQueue,
  removeFromTodayQueue,
  setTodayQueue
} from './store'
import { detectSteamPath, scanFolderForGames } from './steam'
import { getSettings, saveSettings, isIntegrationEnabled } from './settings'
import { resolveSteamLibraries, probeSteamLibraries } from './steamPaths'
import { launchGame, stopDiscordOnQuit } from './launch'
import { resolveGameArtwork, findLocalCoverPath } from './covers'
import { pickRandomGame } from './random'
import { syncSteamLibrary } from './sync'
import { syncAllLibraries } from './syncAll'
import { mergeStoreGames } from './storeImport'
import { scanEpicInstalled } from './epic'
import { scanGogInstalled } from './gog'
import { scanXboxInstalled } from './xbox'
import { scanUbisoftInstalled } from './ubisoft'
import { enrichGameFromIgdb } from './igdb'
import {
  exportLibraryBackup,
  importLibraryBackup,
  readBackupFile,
  writeBackupFile
} from './libraryBackup'
import { IPC_CHANNELS } from '../shared/ipc'
import type { AppSettings, Game, LibraryData, RandomFilters } from '../shared/types'
import { computeLibraryStats } from '../shared/stats'
import { handleDroppedPaths } from './drop'
import { startLibraryWatcher, restartWatcher, stopWatcher } from './watcher'

let mainWindow: BrowserWindow | null = null

// Re-export migrate for ADD_GAME - actually migrate is private in store
// Use inline defaults in ADD_GAME

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#050a08',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function registerIpc(): void {
  ipcMain.handle(IPC_CHANNELS.GET_LIBRARY, () => getLibrary())

  ipcMain.handle(IPC_CHANNELS.SAVE_LIBRARY, async (_e, data: LibraryData) => {
    saveLibrary(data)
    await restartWatcher(mainWindow)
  })

  ipcMain.handle(IPC_CHANNELS.GET_STATS, () => computeLibraryStats(getLibrary()))

  ipcMain.handle(IPC_CHANNELS.GET_SETTINGS, () => getSettings())

  ipcMain.handle(IPC_CHANNELS.SAVE_SETTINGS, async (_e, settings: AppSettings) => {
    saveSettings(settings)
    await restartWatcher(mainWindow)
  })

  ipcMain.handle(IPC_CHANNELS.ADD_GAME, (_e, partial: Omit<Game, 'id' | 'addedAt'>) => {
    const lib = getLibrary()
    const profileId = uuidv4()
    const localCover = findLocalCoverPath(partial.installDir)

    const newGame: Game = {
      hidden: false,
      playTimeMinutes: 0,
      playSessions: 0,
      status: 'backlog',
      collectionIds: [],
      rating: 0,
      tags: [],
      launchProfiles: [{ id: profileId, name: 'По умолчанию' }],
      defaultProfileId: profileId,
      ...partial,
      coverPath: partial.coverPath ?? localCover ?? undefined,
      id: uuidv4(),
      addedAt: Date.now()
    }
    lib.games.push(newGame)
    saveLibrary(lib)
    return newGame
  })

  ipcMain.handle(IPC_CHANNELS.UPDATE_GAME, (_e, game: Game) => {
    const lib = getLibrary()
    const idx = lib.games.findIndex((g) => g.id === game.id)
    if (idx >= 0) lib.games[idx] = game
    saveLibrary(lib)
    return game
  })

  ipcMain.handle(IPC_CHANNELS.REMOVE_GAME, (_e, id: string) => {
    const lib = getLibrary()
    lib.games = lib.games.filter((g) => g.id !== id)
    lib.todayQueue = lib.todayQueue.filter((qid) => qid !== id)
    saveLibrary(lib)
  })

  ipcMain.handle(IPC_CHANNELS.LAUNCH_GAME, async (_e, id: string, profileId?: string) => {
    const lib = getLibrary()
    const game = lib.games.find((g) => g.id === id)
    if (!game) throw new Error('Game not found')
    await launchGame(game, getSettings(), profileId)
  })

  ipcMain.handle(IPC_CHANNELS.GET_ARTWORK, async (_e, gameId: string) => {
    const lib = getLibrary()
    const game = lib.games.find((g) => g.id === gameId)
    if (!game) return null
    const settings = getSettings()
    return resolveGameArtwork(game, settings.steamGridDbApiKey)
  })

  ipcMain.handle(IPC_CHANNELS.PICK_RANDOM, (_e, filters: RandomFilters) => {
    return pickRandomGame(getLibrary().games, filters)
  })

  ipcMain.handle(IPC_CHANNELS.DROP_PATHS, async (_e, paths: string[]) => {
    return handleDroppedPaths(paths)
  })

  ipcMain.handle(IPC_CHANNELS.TODAY_GET, () => getTodayQueue())

  ipcMain.handle(IPC_CHANNELS.TODAY_ADD, (_e, gameId: string) => addToTodayQueue(gameId))

  ipcMain.handle(IPC_CHANNELS.TODAY_REMOVE, (_e, gameId: string) => removeFromTodayQueue(gameId))

  ipcMain.handle(IPC_CHANNELS.TODAY_SET, (_e, ids: string[]) => setTodayQueue(ids))

  ipcMain.handle(IPC_CHANNELS.PICK_EXE, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Executable', extensions: ['exe'] }]
    })
    return result.canceled || !result.filePaths[0] ? null : result.filePaths[0]
  })

  ipcMain.handle(IPC_CHANNELS.PICK_FOLDER, async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory'] })
    return result.canceled || !result.filePaths[0] ? null : result.filePaths[0]
  })

  ipcMain.handle(IPC_CHANNELS.PICK_COVER, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }]
    })
    return result.canceled || !result.filePaths[0] ? null : result.filePaths[0]
  })

  ipcMain.handle(IPC_CHANNELS.PICK_SCRIPT, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'Scripts', extensions: ['bat', 'cmd', 'ps1'] },
        { name: 'All', extensions: ['*'] }
      ]
    })
    return result.canceled || !result.filePaths[0] ? null : result.filePaths[0]
  })

  ipcMain.handle(IPC_CHANNELS.SCAN_FOLDER, async (_e, folderPath: string) => {
    const lib = getLibrary()
    const existing = new Set(lib.games.map((g) => g.executablePath.toLowerCase()))
    const found = await scanFolderForGames(folderPath)
    const added: Game[] = []

    for (const partial of found) {
      if (existing.has(partial.executablePath.toLowerCase())) continue
      const profileId = uuidv4()
      const game: Game = {
        ...partial,
        launchProfiles: [{ id: profileId, name: 'По умолчанию' }],
        defaultProfileId: profileId,
        coverPath: findLocalCoverPath(partial.installDir) ?? undefined,
        id: uuidv4(),
        addedAt: Date.now()
      }
      lib.games.push(game)
      added.push(game)
      existing.add(partial.executablePath.toLowerCase())
    }

    saveLibrary(lib)
    return { added, skipped: found.length - added.length }
  })

  ipcMain.handle(IPC_CHANNELS.DETECT_STEAM, async () => {
    const settings = getSettings()
    if (settings.steamPath) return settings.steamPath
    const { steamPath } = await resolveSteamLibraries(settings)
    return steamPath ?? detectSteamPath()
  })

  ipcMain.handle(IPC_CHANNELS.LIST_STEAM_LIBRARIES, async () => {
    return resolveSteamLibraries(getSettings())
  })

  ipcMain.handle(
    IPC_CHANNELS.PROBE_STEAM_LIBRARIES,
    async (
      _e,
      steamPath: string | undefined,
      discoverAllDrives: boolean,
      manualPaths?: string[]
    ) => {
      return probeSteamLibraries(steamPath, discoverAllDrives, manualPaths ?? [])
    }
  )

  ipcMain.handle(IPC_CHANNELS.IMPORT_STEAM, async () => {
    if (!isIntegrationEnabled('steam')) {
      return { added: [], updated: 0, removed: 0, libraryPaths: [] }
    }
    return syncSteamLibrary()
  })

  ipcMain.handle(IPC_CHANNELS.IMPORT_EPIC, async () => {
    if (!isIntegrationEnabled('epic')) return { added: [], skipped: 0 }
    return mergeStoreGames(await scanEpicInstalled())
  })

  ipcMain.handle(IPC_CHANNELS.IMPORT_GOG, async () => {
    if (!isIntegrationEnabled('gog')) return { added: [], skipped: 0 }
    return mergeStoreGames(await scanGogInstalled())
  })

  ipcMain.handle(IPC_CHANNELS.IMPORT_XBOX, async () => {
    if (!isIntegrationEnabled('xbox')) return { added: [], skipped: 0 }
    return mergeStoreGames(await scanXboxInstalled())
  })

  ipcMain.handle(IPC_CHANNELS.IMPORT_UBISOFT, async () => {
    if (!isIntegrationEnabled('ubisoft')) return { added: [], skipped: 0 }
    return mergeStoreGames(await scanUbisoftInstalled())
  })

  ipcMain.handle(IPC_CHANNELS.IMPORT_ALL, async () => {
    return syncAllLibraries()
  })

  ipcMain.handle(IPC_CHANNELS.ENRICH_IGDB, async (_e, gameId: string) => {
    const lib = getLibrary()
    const game = lib.games.find((g) => g.id === gameId)
    if (!game) throw new Error('Game not found')
    const settings = getSettings()
    const meta = await enrichGameFromIgdb(game.name, settings)
    if (!meta) throw new Error('IGDB: нет данных или неверные ключи Twitch')
    game.igdbId = meta.igdbId
    game.summary = meta.summary
    game.releaseYear = meta.releaseYear
    game.genres = meta.genres
    game.igdbCoverUrl = meta.igdbCoverUrl
    saveLibrary(lib)
    return game
  })

  ipcMain.handle(IPC_CHANNELS.BACKUP_EXPORT, async () => {
    const result = await dialog.showSaveDialog({
      title: 'Экспорт библиотеки',
      defaultPath: `glm-library-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (result.canceled || !result.filePath) return { ok: false as const }
    const backup = exportLibraryBackup()
    await writeBackupFile(result.filePath, backup)
    return { ok: true as const, path: result.filePath }
  })

  ipcMain.handle(IPC_CHANNELS.BACKUP_IMPORT, async (_e, mode: 'merge' | 'replace') => {
    const result = await dialog.showOpenDialog({
      title: 'Импорт библиотеки',
      properties: ['openFile'],
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (result.canceled || !result.filePaths[0]) return { ok: false as const }
    const backup = await readBackupFile(result.filePaths[0])
    importLibraryBackup(backup, mode)
    await restartWatcher(mainWindow)
    return { ok: true as const, games: getLibrary().games.length }
  })
}

app.whenReady().then(() => {
  registerIpc()
  createWindow()

  startLibraryWatcher(mainWindow, async () => {
    await syncAllLibraries()
  })

  globalShortcut.register('Control+Alt+R', () => {
    mainWindow?.webContents.send(IPC_CHANNELS.HOTKEY_RANDOM)
    mainWindow?.focus()
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('will-quit', async () => {
  globalShortcut.unregisterAll()
  stopWatcher()
  await stopDiscordOnQuit()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
