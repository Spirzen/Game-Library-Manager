import ElectronStore from 'electron-store'
import { v4 as uuidv4 } from 'uuid'
import type { Game, GameStatus, LaunchProfile, LibraryData } from '../shared/types'

const Store =
  typeof ElectronStore === 'function'
    ? ElectronStore
    : (ElectronStore as { default: typeof ElectronStore }).default

const defaultLibrary: LibraryData = {
  games: [],
  collections: [],
  todayQueue: [],
  watchPaths: []
}

const store = new Store<{ library: LibraryData }>({
  name: 'game-library',
  defaults: {
    library: defaultLibrary
  }
})

function defaultProfiles(): LaunchProfile[] {
  return [{ id: uuidv4(), name: 'По умолчанию' }]
}

function migrateGame(raw: Game): Game {
  let profiles = raw.launchProfiles?.length ? raw.launchProfiles : defaultProfiles()
  const defaultId = raw.defaultProfileId ?? profiles[0]?.id

  return {
    ...raw,
    hidden: raw.hidden ?? false,
    status: (raw.status as GameStatus) ?? 'backlog',
    playTimeMinutes: raw.playTimeMinutes ?? 0,
    playSessions: raw.playSessions ?? 0,
    collectionIds: raw.collectionIds ?? [],
    rating: typeof raw.rating === 'number' ? Math.min(5, Math.max(0, raw.rating)) : 0,
    tags: raw.tags ?? [],
    launchProfiles: profiles,
    defaultProfileId: defaultId,
    source: raw.source ?? 'manual',
    genres: raw.genres ?? []
  }
}

export function getLibrary(): LibraryData {
  const lib = store.get('library', defaultLibrary)
  return {
    collections: lib.collections ?? [],
    todayQueue: lib.todayQueue ?? [],
    watchPaths: lib.watchPaths ?? [],
    games: (lib.games ?? []).map(migrateGame)
  }
}

export function saveLibrary(data: LibraryData): void {
  store.set('library', {
    ...data,
    todayQueue: (data.todayQueue ?? []).slice(0, 3),
    watchPaths: data.watchPaths ?? []
  })
}

export function getTodayQueue(): string[] {
  return getLibrary().todayQueue.slice(0, 3)
}

export function setTodayQueue(ids: string[]): string[] {
  const lib = getLibrary()
  lib.todayQueue = ids.slice(0, 3)
  saveLibrary(lib)
  return lib.todayQueue
}

export function addToTodayQueue(gameId: string): { ok: boolean; queue: string[] } {
  const lib = getLibrary()
  if (lib.todayQueue.includes(gameId)) {
    return { ok: true, queue: lib.todayQueue }
  }
  if (lib.todayQueue.length >= 3) {
    return { ok: false, queue: lib.todayQueue }
  }
  lib.todayQueue.push(gameId)
  saveLibrary(lib)
  return { ok: true, queue: lib.todayQueue }
}

export function removeFromTodayQueue(gameId: string): string[] {
  const lib = getLibrary()
  lib.todayQueue = lib.todayQueue.filter((id) => id !== gameId)
  saveLibrary(lib)
  return lib.todayQueue
}
