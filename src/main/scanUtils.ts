import { readdir } from 'fs/promises'
import { join } from 'path'
import type { Game, GameSource } from '../shared/types'

const EXE_SKIP = [
  'unins',
  'uninstall',
  'setup',
  'launcher',
  'redist',
  'crashreport',
  'easyanticheat',
  'battleye',
  'galaxy',
  'gog',
  'ubisoft',
  'uplay',
  'origin',
  'eac',
  'battleye',
  'rockstarservice'
]

export async function findMainExecutable(installDir: string, gameName: string): Promise<string | null> {
  async function walk(dir: string, depth: number): Promise<string[]> {
    if (depth > 5) return []
    const exes: string[] = []
    try {
      const entries = await readdir(dir, { withFileTypes: true })
      for (const e of entries) {
        const full = join(dir, e.name)
        if (e.isDirectory() && !e.name.startsWith('.')) {
          exes.push(...(await walk(full, depth + 1)))
        } else if (e.isFile() && e.name.toLowerCase().endsWith('.exe')) {
          const lower = e.name.toLowerCase()
          if (EXE_SKIP.some((s) => lower.includes(s))) continue
          exes.push(full)
        }
      }
    } catch {
      /* inaccessible */
    }
    return exes
  }

  const all = await walk(installDir, 0)
  if (!all.length) return null

  const normalizedName = gameName.toLowerCase().replace(/[^a-z0-9]/g, '')
  const scored = all.map((exe) => {
    const base = exe
      .split(/[/\\]/)
      .pop()!
      .toLowerCase()
      .replace('.exe', '')
      .replace(/[^a-z0-9]/g, '')
    let score = 0
    if (base === normalizedName) score += 100
    else if (base.includes(normalizedName) || normalizedName.includes(base)) score += 50
    if (exe.toLowerCase().includes('win64')) score += 10
    if (exe.toLowerCase().includes('binaries')) score += 8
    if (exe.toLowerCase().includes('\\bin\\')) score += 5
    return { exe, score }
  })

  scored.sort((a, b) => b.score - a.score)
  return scored[0]?.exe ?? all[0]
}

export function createStoreDraft(
  partial: Omit<Game, 'id' | 'addedAt' | 'launchProfiles' | 'defaultProfileId'>
): Omit<Game, 'id' | 'addedAt'> {
  return {
    favorite: false,
    hidden: false,
    status: 'backlog',
    collectionIds: [],
    rating: 0,
    tags: [],
    launchProfiles: [],
    playTimeMinutes: 0,
    playSessions: 0,
    ...partial
  }
}

export type StoreGameDraft = Omit<Game, 'id' | 'addedAt'>

export function draftKey(source: GameSource, id: string, exe: string): string {
  return `${source}:${id}:${exe.toLowerCase()}`
}
