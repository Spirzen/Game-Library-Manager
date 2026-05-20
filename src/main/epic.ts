import { readdir, readFile } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import type { Game } from '../shared/types'

const MANIFEST_DIR = join(process.env.ProgramData ?? 'C:\\ProgramData', 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests')

interface EpicItem {
  DisplayName?: string
  InstallLocation?: string
  LaunchExecutable?: string
  AppName?: string
  CatalogItemId?: string
  bIsApplication?: boolean
}

export function detectEpicManifestsDir(): string | null {
  if (existsSync(MANIFEST_DIR)) return MANIFEST_DIR
  return null
}

export async function scanEpicInstalled(): Promise<Omit<Game, 'id' | 'addedAt'>[]> {
  if (!existsSync(MANIFEST_DIR)) return []

  const games: Omit<Game, 'id' | 'addedAt'>[] = []
  let files: string[]
  try {
    files = await readdir(MANIFEST_DIR)
  } catch {
    return []
  }

  for (const file of files) {
    if (!file.endsWith('.item')) continue
    let raw: string
    try {
      raw = await readFile(join(MANIFEST_DIR, file), 'utf-8')
    } catch {
      continue
    }
    let data: EpicItem
    try {
      data = JSON.parse(raw) as EpicItem
    } catch {
      continue
    }

    if (data.bIsApplication === false) continue
    const install = data.InstallLocation?.trim()
    const exeRel = data.LaunchExecutable?.trim()
    const name = data.DisplayName?.trim() || data.AppName
    if (!install || !exeRel || !name) continue

    const exePath = join(install, exeRel.replace(/\\/g, '\\'))
    if (!existsSync(exePath)) continue

    games.push({
      name,
      executablePath: exePath,
      installDir: install,
      source: 'epic',
      epicCatalogItemId: data.CatalogItemId,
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

  return games
}
