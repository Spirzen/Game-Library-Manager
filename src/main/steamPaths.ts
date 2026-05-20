import { existsSync, readdirSync } from 'fs'
import { readdir, readFile } from 'fs/promises'
import { join, normalize } from 'path'
import { queryRegistryTree } from './registry'
import { detectSteamPath } from './steam'
import type { AppSettings, SteamLibrariesInfo } from '../shared/types'

/** Приводит путь к каталогу steamapps */
export function normalizeSteamappsPath(input: string): string {
  let p = normalize(input.trim().replace(/\//g, '\\'))
  if (!p) return p
  const lower = p.toLowerCase()
  if (lower.endsWith('steamapps')) return p
  if (lower.endsWith('steamlibrary')) return join(p, 'steamapps')
  return join(p, 'steamapps')
}

function pathLooksLikeSteamapps(dir: string): boolean {
  if (!existsSync(dir)) return false
  try {
    const vdf = join(dir, 'libraryfolders.vdf')
    if (existsSync(vdf)) return true
    const entries = readdirSync(dir)
    return entries.some((f) => f.startsWith('appmanifest_') && f.endsWith('.acf'))
  } catch {
    return false
  }
}

/** Извлекает пути из libraryfolders.vdf (все форматы Steam) */
export function extractPathsFromLibraryFoldersVdf(raw: string): string[] {
  const paths = new Set<string>()

  for (const match of raw.matchAll(/"path"\s+"((?:\\.|[^"\\])*)"/gi)) {
    let p = match[1].replace(/\\\\/g, '\\')
    if (p) paths.add(normalizeSteamappsPath(p))
  }

  for (const match of raw.matchAll(/"path"\s+"(\\\\[^"]+)"/gi)) {
    let p = match[1].replace(/\\\\/g, '\\')
    if (p) paths.add(normalizeSteamappsPath(p))
  }

  return [...paths]
}

export async function readLibraryPathsFromSteamInstall(steamPath: string): Promise<string[]> {
  const paths = new Set<string>()
  const main = normalizeSteamappsPath(join(steamPath, 'steamapps'))
  if (pathLooksLikeSteamapps(main)) paths.add(main)

  const vdfPath = join(steamPath, 'steamapps', 'libraryfolders.vdf')
  if (existsSync(vdfPath)) {
    const raw = await readFile(vdfPath, 'utf-8')
    for (const p of extractPathsFromLibraryFoldersVdf(raw)) {
      if (pathLooksLikeSteamapps(p)) paths.add(p)
    }
  }

  return [...paths]
}

export async function getSteamPathFromRegistry(): Promise<string | null> {
  if (process.platform !== 'win32') return null
  const trees = await queryRegistryTree('HKCU\\Software\\Valve\\Steam')
  for (const entry of trees) {
    const p = entry.values.SteamPath ?? entry.values.InstallPath
    if (p && existsSync(join(p, 'steam.exe'))) return p.replace(/\//g, '\\')
  }
  return null
}

/** Типовые расположения Steam Library на других дисках (без полного сканирования диска) */
export async function discoverCommonSteamappsOnDrives(): Promise<string[]> {
  const found = new Set<string>()
  const letters = 'DEFGHIJKLMNOPQRSTUVWXYZ'.split('')

  const suffixes = [
    'SteamLibrary\\steamapps',
    'Steam\\steamapps',
    'Games\\SteamLibrary\\steamapps',
    'Games\\Steam\\steamapps',
    'Program Files (x86)\\Steam\\steamapps',
    'Program Files\\Steam\\steamapps'
  ]

  for (const letter of letters) {
    for (const suffix of suffixes) {
      const dir = `${letter}:\\${suffix}`
      if (pathLooksLikeSteamapps(dir)) found.add(normalize(dir))
    }
  }

  return [...found]
}

export async function resolveSteamLibraries(settings: AppSettings): Promise<SteamLibrariesInfo> {
  const steamPath =
    settings.steamPath?.trim() ||
    detectSteamPath() ||
    (await getSteamPathFromRegistry()) ||
    null

  const manualPaths: string[] = []
  for (const raw of settings.steamLibraryPaths ?? []) {
    const norm = normalizeSteamappsPath(raw)
    if (norm && pathLooksLikeSteamapps(norm)) manualPaths.push(norm)
  }

  const autoSet = new Set<string>()

  if (steamPath) {
    const fromInstall = await readLibraryPathsFromSteamInstall(steamPath)
    fromInstall.forEach((p) => autoSet.add(p))
  }

  if (settings.features?.discoverSteamOnAllDrives !== false) {
    const common = await discoverCommonSteamappsOnDrives()
    common.forEach((p) => autoSet.add(p))
  }

  const allSet = new Set<string>([...manualPaths, ...autoSet])
  return {
    steamPath,
    autoPaths: [...autoSet],
    manualPaths,
    allPaths: [...allSet]
  }
}

/** Для UI: пересканировать пути до сохранения настроек */
export async function probeSteamLibraries(
  steamPath: string | undefined,
  discoverAllDrives: boolean,
  manualPaths: string[] = []
): Promise<SteamLibrariesInfo> {
  return resolveSteamLibraries({
    preferSteamProtocol: true,
    discordEnabled: false,
    watchEnabled: true,
    watchSteamLibraries: true,
    steamPath,
    steamLibraryPaths: manualPaths,
    integrations: {
      steam: true,
      epic: true,
      gog: true,
      xbox: true,
      ubisoft: true
    },
    features: {
      dragDropImport: true,
      igdbEnrichment: true,
      discordRpc: false,
      confirmDelete: true,
      showHiddenInLibrary: false,
      discoverSteamOnAllDrives: discoverAllDrives
    }
  })
}
