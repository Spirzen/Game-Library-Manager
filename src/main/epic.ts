import { readdir, readFile } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { createStoreDraft, type StoreGameDraft } from './scanUtils'

const MANIFEST_DIR = join(
  process.env.ProgramData ?? 'C:\\ProgramData',
  'Epic',
  'EpicGamesLauncher',
  'Data',
  'Manifests'
)

interface EpicItem {
  DisplayName?: string
  InstallLocation?: string
  LaunchExecutable?: string
  AppName?: string
  CatalogItemId?: string
  bIsApplication?: boolean
}

export async function scanEpicInstalled(): Promise<StoreGameDraft[]> {
  if (!existsSync(MANIFEST_DIR)) return []

  const games: StoreGameDraft[] = []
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
    const name = data.DisplayName?.trim() || data.AppName?.trim()
    if (!install || !exeRel || !name) continue

    const exePath = join(install, exeRel.replace(/\//g, '\\'))
    if (!existsSync(exePath)) continue

    games.push(
      createStoreDraft({
        name,
        executablePath: exePath,
        installDir: install,
        source: 'epic',
        epicCatalogItemId: data.CatalogItemId
      })
    )
  }

  return games
}
