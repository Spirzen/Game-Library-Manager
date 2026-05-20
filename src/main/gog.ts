import { readdir, readFile, stat } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { createStoreDraft, findMainExecutable, type StoreGameDraft } from './scanUtils'

function gogGamesRoots(): string[] {
  const candidates = [
    join(process.env['ProgramFiles(x86)'] ?? '', 'GOG Galaxy', 'Games'),
    join(process.env.ProgramFiles ?? '', 'GOG Galaxy', 'Games'),
    join(process.env.LOCALAPPDATA ?? '', 'GOG.com', 'Galaxy', 'Applications')
  ]
  return candidates.filter((p) => p && existsSync(p))
}

export async function scanGogInstalled(): Promise<StoreGameDraft[]> {
  const games: StoreGameDraft[] = []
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

      const exe = await findMainExecutable(gameDir, displayName)
      if (!exe) continue
      const key = gogId ?? exe.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)

      games.push(
        createStoreDraft({
          name: displayName,
          executablePath: exe,
          installDir: gameDir,
          source: 'gog',
          gogGameId: gogId
        })
      )
    }
  }

  return games
}
