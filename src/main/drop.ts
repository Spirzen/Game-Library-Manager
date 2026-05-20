import { stat } from 'fs/promises'
import { basename, dirname, extname } from 'path'
import { v4 as uuidv4 } from 'uuid'
import { getLibrary, saveLibrary } from './store'
import { scanFolderForGames } from './steam'
import { findLocalCoverPath } from './covers'
import { getSettings } from './settings'
import type { Game } from '../shared/types'

export interface DropResult {
  added: number
  scanned: number
  skipped: number
}

export async function handleDroppedPaths(paths: string[]): Promise<DropResult> {
  if (!getSettings().features.dragDropImport) {
    return { added: 0, scanned: 0, skipped: paths.length }
  }
  const lib = getLibrary()
  const existing = new Set(lib.games.map((g) => g.executablePath.toLowerCase()))
  let added = 0
  let scanned = 0
  let skipped = 0

  for (const p of paths) {
    let st
    try {
      st = await stat(p)
    } catch {
      continue
    }

    if (st.isDirectory()) {
      const found = await scanFolderForGames(p)
      scanned += found.length
      for (const partial of found) {
        if (existing.has(partial.executablePath.toLowerCase())) {
          skipped++
          continue
        }
        const game: Game = {
          ...partial,
          coverPath: findLocalCoverPath(partial.installDir) ?? undefined,
          id: uuidv4(),
          addedAt: Date.now()
        }
        lib.games.push(game)
        existing.add(partial.executablePath.toLowerCase())
        added++
      }
    } else if (st.isFile() && extname(p).toLowerCase() === '.exe') {
      if (existing.has(p.toLowerCase())) {
        skipped++
        continue
      }
      const name = basename(p, '.exe')
      const profileId = uuidv4()
      const game: Game = {
        id: uuidv4(),
        name,
        executablePath: p,
        installDir: dirname(p),
        source: 'manual',
        favorite: false,
        hidden: false,
        status: 'backlog',
        collectionIds: [],
        rating: 0,
        tags: [],
        launchProfiles: [{ id: profileId, name: 'По умолчанию' }],
        defaultProfileId: profileId,
        playTimeMinutes: 0,
        playSessions: 0,
        addedAt: Date.now()
      }
      lib.games.push(game)
      existing.add(p.toLowerCase())
      added++
    }
  }

  saveLibrary(lib)
  return { added, scanned, skipped }
}
