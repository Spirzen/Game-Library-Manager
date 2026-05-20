import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc'
import type { IpcApi } from '../shared/ipc'

const api: IpcApi = {
  getLibrary: () => ipcRenderer.invoke(IPC_CHANNELS.GET_LIBRARY),
  saveLibrary: (data) => ipcRenderer.invoke(IPC_CHANNELS.SAVE_LIBRARY, data),
  getSettings: () => ipcRenderer.invoke(IPC_CHANNELS.GET_SETTINGS),
  saveSettings: (settings) => ipcRenderer.invoke(IPC_CHANNELS.SAVE_SETTINGS, settings),
  getStats: () => ipcRenderer.invoke(IPC_CHANNELS.GET_STATS),
  addGame: (game) => ipcRenderer.invoke(IPC_CHANNELS.ADD_GAME, game),
  updateGame: (game) => ipcRenderer.invoke(IPC_CHANNELS.UPDATE_GAME, game),
  removeGame: (id) => ipcRenderer.invoke(IPC_CHANNELS.REMOVE_GAME, id),
  launchGame: (id, profileId) => ipcRenderer.invoke(IPC_CHANNELS.LAUNCH_GAME, id, profileId),
  getGameArtwork: (gameId) => ipcRenderer.invoke(IPC_CHANNELS.GET_ARTWORK, gameId),
  pickExecutable: () => ipcRenderer.invoke(IPC_CHANNELS.PICK_EXE),
  pickFolder: () => ipcRenderer.invoke(IPC_CHANNELS.PICK_FOLDER),
  pickCoverImage: () => ipcRenderer.invoke(IPC_CHANNELS.PICK_COVER),
  pickScript: () => ipcRenderer.invoke(IPC_CHANNELS.PICK_SCRIPT),
  scanFolder: (folderPath) => ipcRenderer.invoke(IPC_CHANNELS.SCAN_FOLDER, folderPath),
  importSteam: (steamPath) => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_STEAM, steamPath),
  importEpic: () => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_EPIC),
  importGog: () => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_GOG),
  importXbox: () => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_XBOX),
  importUbisoft: () => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_UBISOFT),
  importAllStores: () => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_ALL),
  enrichGameIgdb: (gameId) => ipcRenderer.invoke(IPC_CHANNELS.ENRICH_IGDB, gameId),
  exportLibraryBackup: () => ipcRenderer.invoke(IPC_CHANNELS.BACKUP_EXPORT),
  importLibraryBackup: (mode) => ipcRenderer.invoke(IPC_CHANNELS.BACKUP_IMPORT, mode),
  detectSteamPath: () => ipcRenderer.invoke(IPC_CHANNELS.DETECT_STEAM),
  listSteamLibraries: () => ipcRenderer.invoke(IPC_CHANNELS.LIST_STEAM_LIBRARIES),
  probeSteamLibraries: (steamPath, discoverAllDrives, manualPaths) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROBE_STEAM_LIBRARIES, steamPath, discoverAllDrives, manualPaths),
  pickRandom: (filters) => ipcRenderer.invoke(IPC_CHANNELS.PICK_RANDOM, filters),
  handleDrop: (paths) => ipcRenderer.invoke(IPC_CHANNELS.DROP_PATHS, paths),
  getTodayQueue: () => ipcRenderer.invoke(IPC_CHANNELS.TODAY_GET),
  addToTodayQueue: (gameId) => ipcRenderer.invoke(IPC_CHANNELS.TODAY_ADD, gameId),
  removeFromTodayQueue: (gameId) => ipcRenderer.invoke(IPC_CHANNELS.TODAY_REMOVE, gameId),
  setTodayQueue: (ids) => ipcRenderer.invoke(IPC_CHANNELS.TODAY_SET, ids),
  onHotkeyRandom: (callback) => {
    const handler = (): void => callback()
    ipcRenderer.on(IPC_CHANNELS.HOTKEY_RANDOM, handler)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.HOTKEY_RANDOM, handler)
  },
  onLibraryUpdated: (callback) => {
    const handler = (): void => callback()
    ipcRenderer.on(IPC_CHANNELS.LIBRARY_UPDATED, handler)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.LIBRARY_UPDATED, handler)
  }
}

contextBridge.exposeInMainWorld('api', api)
