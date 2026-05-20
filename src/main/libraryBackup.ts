import { readFile, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { getLibrary, saveLibrary } from './store'
import type { LibraryData } from '../shared/types'

export const BACKUP_VERSION = 2

export interface LibraryBackup {
  version: number
  exportedAt: number
  data: LibraryData
}

export function exportLibraryBackup(): LibraryBackup {
  return {
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    data: getLibrary()
  }
}

export function importLibraryBackup(raw: LibraryBackup, mode: 'merge' | 'replace'): LibraryData {
  if (!raw?.data?.games) throw new Error('Некорректный файл библиотеки')

  if (mode === 'replace') {
    saveLibrary({
      games: raw.data.games,
      collections: raw.data.collections ?? [],
      todayQueue: (raw.data.todayQueue ?? []).slice(0, 3),
      watchPaths: raw.data.watchPaths ?? []
    })
    return getLibrary()
  }

  const current = getLibrary()
  const byExe = new Map(current.games.map((g) => [g.executablePath.toLowerCase(), g]))
  const bySteam = new Map(
    current.games.filter((g) => g.steamAppId).map((g) => [g.steamAppId!, g])
  )

  for (const g of raw.data.games) {
    if (g.steamAppId && bySteam.has(g.steamAppId)) continue
    if (byExe.has(g.executablePath.toLowerCase())) continue
    current.games.push(g)
    byExe.set(g.executablePath.toLowerCase(), g)
    if (g.steamAppId) bySteam.set(g.steamAppId, g)
  }

  const collectionIds = new Set(current.collections.map((c) => c.id))
  for (const c of raw.data.collections ?? []) {
    if (!collectionIds.has(c.id)) {
      current.collections.push(c)
      collectionIds.add(c.id)
    }
  }

  saveLibrary(current)
  return getLibrary()
}

export async function readBackupFile(path: string): Promise<LibraryBackup> {
  if (!existsSync(path)) throw new Error('Файл не найден')
  const text = await readFile(path, 'utf-8')
  const parsed = JSON.parse(text) as LibraryBackup
  return parsed
}

export async function writeBackupFile(path: string, backup: LibraryBackup): Promise<void> {
  await writeFile(path, JSON.stringify(backup, null, 2), 'utf-8')
}
