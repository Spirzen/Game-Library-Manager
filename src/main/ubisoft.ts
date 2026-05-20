import { existsSync } from 'fs'
import { join } from 'path'
import { createStoreDraft, findMainExecutable, type StoreGameDraft } from './scanUtils'
import { queryRegistryTree } from './registry'
import { readdir, stat } from 'fs/promises'

const REG_PATHS = [
  'HKLM\\SOFTWARE\\WOW6432Node\\Ubisoft\\Launcher\\Installs',
  'HKLM\\SOFTWARE\\Ubisoft\\Launcher\\Installs'
]

function ubisoftLauncherRoots(): string[] {
  const roots = [
    join(process.env['ProgramFiles(x86)'] ?? '', 'Ubisoft', 'Ubisoft Game Launcher'),
    join(process.env.ProgramFiles ?? '', 'Ubisoft', 'Ubisoft Game Launcher')
  ]
  return roots.filter((p) => p && existsSync(p))
}

async function scanUbisoftRegistry(): Promise<StoreGameDraft[]> {
  const games: StoreGameDraft[] = []
  const seen = new Set<string>()

  for (const regPath of REG_PATHS) {
    const entries = await queryRegistryTree(regPath)
    for (const entry of entries) {
      if (!entry.path.includes('\\Installs\\')) continue

      const installDir = entry.values.InstallDir ?? entry.values.installDir
      const name =
        entry.values.DisplayName ??
        entry.values.displayName ??
        entry.values.Name ??
        entry.path.split('\\').pop() ??
        'Ubisoft Game'

      const installId = entry.path.split('\\').pop()
      if (!installDir || !existsSync(installDir)) continue

      const exe = await findMainExecutable(installDir, name)
      if (!exe) continue

      const key = installId ?? exe.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)

      games.push(
        createStoreDraft({
          name,
          executablePath: exe,
          installDir,
          source: 'ubisoft',
          ubisoftInstallId: installId
        })
      )
    }
  }

  return games
}

/** Fallback: game folders next to launcher */
async function scanUbisoftFolders(): Promise<StoreGameDraft[]> {
  const games: StoreGameDraft[] = []
  const seen = new Set<string>()

  for (const launcherRoot of ubisoftLauncherRoots()) {
    let entries: string[]
    try {
      entries = await readdir(launcherRoot)
    } catch {
      continue
    }

    for (const name of entries) {
      if (name.toLowerCase().includes('launcher') || name === 'cache' || name === 'logs') continue
      const gameDir = join(launcherRoot, name)
      try {
        const st = await stat(gameDir)
        if (!st.isDirectory()) continue
      } catch {
        continue
      }

      const exe = await findMainExecutable(gameDir, name)
      if (!exe) continue
      const key = exe.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)

      games.push(
        createStoreDraft({
          name,
          executablePath: exe,
          installDir: gameDir,
          source: 'ubisoft',
          ubisoftInstallId: name
        })
      )
    }
  }

  return games
}

export async function scanUbisoftInstalled(): Promise<StoreGameDraft[]> {
  const byKey = new Map<string, StoreGameDraft>()

  for (const g of [...(await scanUbisoftRegistry()), ...(await scanUbisoftFolders())]) {
    const k = g.ubisoftInstallId ?? g.executablePath.toLowerCase()
    if (!byKey.has(k)) byKey.set(k, g)
  }

  return [...byKey.values()]
}
