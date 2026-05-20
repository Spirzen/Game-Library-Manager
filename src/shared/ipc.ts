import type {
  AppSettings,
  Game,
  LibraryData,
  LibraryStats,
  RandomFilters,
  ScanFolderResult,
  SteamImportResult,
  SteamLibrariesInfo,
  StoreImportResult
} from './types'
import type { SyncAllResult } from './types'

export interface IpcApi {
  getLibrary: () => Promise<LibraryData>
  saveLibrary: (data: LibraryData) => Promise<void>
  getSettings: () => Promise<AppSettings>
  saveSettings: (settings: AppSettings) => Promise<void>
  getStats: () => Promise<LibraryStats>
  addGame: (game: Omit<Game, 'id' | 'addedAt'>) => Promise<Game>
  updateGame: (game: Game) => Promise<Game>
  removeGame: (id: string) => Promise<void>
  launchGame: (id: string, profileId?: string) => Promise<Game>
  getGameArtwork: (gameId: string) => Promise<string | null>
  pickExecutable: () => Promise<string | null>
  pickFolder: () => Promise<string | null>
  pickCoverImage: () => Promise<string | null>
  pickScript: () => Promise<string | null>
  scanFolder: (folderPath: string) => Promise<ScanFolderResult>
  importSteam: (steamPath?: string) => Promise<SteamImportResult>
  importEpic: () => Promise<StoreImportResult>
  importGog: () => Promise<StoreImportResult>
  importXbox: () => Promise<StoreImportResult>
  importUbisoft: () => Promise<StoreImportResult>
  importAllStores: () => Promise<SyncAllResult>
  enrichGameIgdb: (gameId: string) => Promise<Game>
  exportLibraryBackup: () => Promise<{ ok: boolean; path?: string }>
  importLibraryBackup: (mode: 'merge' | 'replace') => Promise<{ ok: boolean; games?: number }>
  detectSteamPath: () => Promise<string | null>
  listSteamLibraries: () => Promise<SteamLibrariesInfo>
  probeSteamLibraries: (
    steamPath: string | undefined,
    discoverAllDrives: boolean,
    manualPaths?: string[]
  ) => Promise<SteamLibrariesInfo>
  pickRandom: (filters: RandomFilters) => Promise<Game | null>
  handleDrop: (paths: string[]) => Promise<{ added: number; scanned: number; skipped: number }>
  getTodayQueue: () => Promise<string[]>
  addToTodayQueue: (gameId: string) => Promise<{ ok: boolean; queue: string[] }>
  removeFromTodayQueue: (gameId: string) => Promise<string[]>
  setTodayQueue: (ids: string[]) => Promise<string[]>
  onHotkeyRandom: (callback: () => void) => () => void
  onLibraryUpdated: (callback: () => void) => () => void
}

export const IPC_CHANNELS = {
  GET_LIBRARY: 'library:get',
  SAVE_LIBRARY: 'library:save',
  GET_SETTINGS: 'settings:get',
  SAVE_SETTINGS: 'settings:save',
  GET_STATS: 'library:stats',
  ADD_GAME: 'game:add',
  UPDATE_GAME: 'game:update',
  REMOVE_GAME: 'game:remove',
  LAUNCH_GAME: 'game:launch',
  GET_ARTWORK: 'game:get-artwork',
  PICK_EXE: 'exe:pick',
  PICK_FOLDER: 'folder:pick',
  PICK_COVER: 'cover:pick',
  PICK_SCRIPT: 'script:pick',
  SCAN_FOLDER: 'folder:scan',
  IMPORT_STEAM: 'steam:import',
  IMPORT_EPIC: 'epic:import',
  IMPORT_GOG: 'gog:import',
  IMPORT_XBOX: 'xbox:import',
  IMPORT_UBISOFT: 'ubisoft:import',
  IMPORT_ALL: 'stores:import-all',
  ENRICH_IGDB: 'igdb:enrich',
  BACKUP_EXPORT: 'backup:export',
  BACKUP_IMPORT: 'backup:import',
  DETECT_STEAM: 'steam:detect-path',
  LIST_STEAM_LIBRARIES: 'steam:list-libraries',
  PROBE_STEAM_LIBRARIES: 'steam:probe-libraries',
  PICK_RANDOM: 'game:pick-random',
  DROP_PATHS: 'drop:paths',
  HOTKEY_RANDOM: 'hotkey:random',
  LIBRARY_UPDATED: 'library:updated',
  TODAY_GET: 'today:get',
  TODAY_ADD: 'today:add',
  TODAY_REMOVE: 'today:remove',
  TODAY_SET: 'today:set'
} as const
