import { readdir, readFile, stat } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import type { Game } from '../shared/types'

function gogGamesRoots(): string[] {
  const candidates = [
    join(process.env['ProgramFiles(x86)'] ?? '', 'GOG Galaxy', 'Games'),
    join(process.env.ProgramFiles ?? '', 'GOG Galaxy', 'Games'),
    join(process.env.LOCALAPPDATA ?? '', 'GOG.com', 'Galaxy', 'Applications')
  ]
  return candidates.filter((p) => p && existsSync(p))
}

async function findMainExe(gameDir: string, gameName: string): Promise<string | null> {
  const skip = ['unins', 'galaxy', 'gog', 'webhelper', 'setup', 'crash']
  const exes: { path: string; score: number }[] = []

  async function walk(dir: string, depth: number): Promise<void> {
    if (depth > 3) return
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const e of entries) {
      const full = join(dir, e.name)
      if (e.isDirectory() && !e.name.startsWith('.')) {
        await walk(full, depth + 1)
      } else if (e.isFile() && e.name.toLowerCase().endsWith('.exe')) {
        const lower = e.name.toLowerCase()
        if (skip.some((s) => lower.includes(s))) continue
        let score = 0
        const base = lower.replace('.exe', '').replace(/[^a-z0-9]/g, '')
        const norm = gameName.toLowerCase().replace(/[^a-z0-9]/g, '')
        if (base === norm) score += 50
        if (lower.includes('win64')) score += 10
        exes.push({ path: full, score })
      }
    }
  }

  await walk(gameDir, 0)
  if (!exes.length) return null
  exes.sort((a, b) => b.score - a.score)
  return exes[0]?.path ?? null
}

export async function scanGogInstalled(): Promise<Omit<Game, 'id' | 'addedAt'>[]> {
  const games: Omit<Game, 'id' | 'addedAt'>[] = []
  const seen = new Set<string>()

  for (const root of gogGamesRoots()) {
    let dirs: string[]
    try {
      dirs = await readdir(root)
    } catch {
      continue
    }

    for (const dirName of dirs) {
      const gameDir = join(root, dirName)
      try {
        const st = await stat(gameDir)
        if (!st.isDirectory()) continue
      } catch {
        continue
      }

      let displayName = dirName
      let gogId: string | undefined

      try {
        const files = await readdir(gameDir)
        const infoFile = files.find((f) => /^goggame-.*\.(info|json)$/i.test(f))
        if (infoFile) {
          const raw = await readFile(join(gameDir, infoFile), 'utf-8')
          const j = JSON.parse(raw) as { gameId?: string | number; name?: string }
          if (j.gameId != null) gogId = String(j.gameId)
          if (j.name) displayName = j.name
        }
      } catch {
        /* use dir name */
      }

      const exe = await findMainExe(gameDir, displayName)
      if (!exe) continue
      const key = exe.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)

      games.push({
        name: displayName,
        executablePath: exe,
        installDir: gameDir,
        source: 'gog',
        gogGameId: gogId,
        favorite: false,
        hidden: false,
        status: 'backlog',
        collectionIds: [],
        rating: 0,
        tags: [],
        launchProfiles: [],
        playTimeMinutes: 0,
        playSessions: 0
      })
    }
  }

  return games
}
