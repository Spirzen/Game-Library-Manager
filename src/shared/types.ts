export type GameStatus = 'backlog' | 'playing' | 'completed' | 'abandoned' | 'wishlist'

export type GameSource = 'manual' | 'folder' | 'steam' | 'epic' | 'gog' | 'xbox' | 'ubisoft'

export interface LaunchProfile {
  id: string
  name: string
  executablePath?: string
  args?: string
  cwd?: string
  runAsAdmin?: boolean
  preLaunchScript?: string
  useSteamLaunch?: boolean
}

export interface Game {
  id: string
  name: string
  executablePath: string
  installDir?: string
  coverPath?: string
  source: GameSource
  steamAppId?: string
  epicCatalogItemId?: string
  gogGameId?: string
  xboxTitleId?: string
  xboxConfigPath?: string
  ubisoftInstallId?: string
  favorite: boolean
  hidden: boolean
  status: GameStatus
  collectionIds: string[]
  /** 0 = без оценки, 1–5 звёзд */
  rating: number
  tags: string[]
  launchProfiles: LaunchProfile[]
  defaultProfileId?: string
  notes?: string
  /** IGDB */
  igdbId?: number
  summary?: string
  releaseYear?: number
  genres?: string[]
  igdbCoverUrl?: string
  addedAt: number
  lastPlayedAt?: number
  playTimeMinutes: number
  playSessions: number
}

export interface Collection {
  id: string
  name: string
  color: string
  createdAt: number
}

export interface LibraryData {
  games: Game[]
  collections: Collection[]
  todayQueue: string[]
  watchPaths: string[]
}

export interface StoreIntegrations {
  steam: boolean
  epic: boolean
  gog: boolean
  xbox: boolean
  ubisoft: boolean
}

export interface AppFeatures {
  /** Импорт перетаскиванием exe/папок */
  dragDropImport: boolean
  /** Кнопка «Подтянуть из IGDB» */
  igdbEnrichment: boolean
  /** Discord Rich Presence (дублирует discordEnabled при сохранении) */
  discordRpc: boolean
  /** Подтверждение перед удалением игры */
  confirmDelete: boolean
  /** Показывать скрытые игры в общем списке */
  showHiddenInLibrary: boolean
  /** Искать Steam Library на дисках D:–Z: (типовые пути) */
  discoverSteamOnAllDrives: boolean
  /** Удалять из GLM игры Steam, которых нет в последнем скане (опасно при неполных путях) */
  pruneMissingSteamGames: boolean
  /** Только .acf + steam://, без поиска .exe в папках игр (быстро) */
  fastSteamImport: boolean
}

export interface SteamLibrariesInfo {
  steamPath: string | null
  autoPaths: string[]
  manualPaths: string[]
  allPaths: string[]
}

export interface AppSettings {
  steamPath?: string
  /** Папки steamapps (ручные), например D:\SteamLibrary\steamapps */
  steamLibraryPaths?: string[]
  preferSteamProtocol: boolean
  steamGridDbApiKey?: string
  discordEnabled: boolean
  discordClientId?: string
  watchEnabled: boolean
  watchSteamLibraries: boolean
  globalPreLaunchScript?: string
  igdbClientId?: string
  igdbClientSecret?: string
  integrations: StoreIntegrations
  features: AppFeatures
}

export const DEFAULT_INTEGRATIONS: StoreIntegrations = {
  steam: true,
  epic: true,
  gog: true,
  xbox: true,
  ubisoft: true
}

export const DEFAULT_FEATURES: AppFeatures = {
  dragDropImport: true,
  igdbEnrichment: true,
  discordRpc: false,
  confirmDelete: true,
  showHiddenInLibrary: false,
  discoverSteamOnAllDrives: true,
  pruneMissingSteamGames: false,
  fastSteamImport: true
}

export const STORE_INTEGRATION_LABELS: Record<keyof StoreIntegrations, string> = {
  steam: 'Steam',
  epic: 'Epic Games',
  gog: 'GOG Galaxy',
  xbox: 'Xbox (PC)',
  ubisoft: 'Ubisoft Connect'
}

export interface RandomFilters {
  favoritesOnly?: boolean
  collectionId?: string | null
  minDaysSincePlay?: number
  excludeRecentHours?: number
  excludeHidden?: boolean
  status?: GameStatus | null
}

export interface ScanFolderResult {
  added: Game[]
  skipped: number
}

export interface SteamImportResult {
  added: Game[]
  updated: number
  removed: number
  libraryPaths: string[]
  steamPath?: string
  /** Сколько appmanifest_*.acf обработано */
  scannedManifests?: number
  /** Уже были в библиотеке (обновлены или без изменений) */
  matchedExisting?: number
  /** Пропущено: не установлено / нет папки common */
  skippedNotInstalled?: number
  /** Импортировано без локального exe (запуск через steam://) */
  importedViaSteamProtocol?: number
  /** Сколько уникальных игр найдено при скане */
  foundInScan?: number
}

export interface StoreImportResult {
  added: Game[]
  skipped: number
}

export interface SyncAllResult {
  steam: SteamImportResult | null
  steamError?: string
  epic: StoreImportResult
  gog: StoreImportResult
  xbox: StoreImportResult
  ubisoft: StoreImportResult
}

export interface LibraryStats {
  total: number
  visible: number
  byStatus: Record<GameStatus, number>
  bySource: Record<GameSource, number>
  totalPlayTimeMinutes: number
  totalSessions: number
  favorites: number
}

export type SortMode = 'name' | 'added' | 'lastPlayed' | 'playTime' | 'rating'

export const GAME_STATUS_LABELS: Record<GameStatus, string> = {
  backlog: 'Бэклог',
  playing: 'Играю',
  completed: 'Прошёл',
  abandoned: 'Забросил',
  wishlist: 'Хочу купить'
}

export const GAME_SOURCE_LABELS: Record<GameSource, string> = {
  manual: 'ручн.',
  folder: 'папка',
  steam: 'steam',
  epic: 'epic',
  gog: 'gog',
  xbox: 'xbox',
  ubisoft: 'ubisoft'
}
