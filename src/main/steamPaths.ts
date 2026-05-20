import { existsSync, readdirSync } from 'fs'
import { readFile } from 'fs/promises'
import { join, normalize } from 'path'
import { queryRegistryKey } from './registry'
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

/** Папка установки Steam (где steam.exe), не библиотека на другом диске */
export async function resolveSteamClientPath(settings: AppSettings): Promise<string | null> {
  const hint = settings.steamPath?.trim()
  if (hint && existsSync(join(hint, 'steam.exe'))) return hint

  const detected = detectSteamPath()
  if (detected) return detected

  return getSteamPathFromRegistry()
}

function tryAddLibraryPath(paths: Set<string>, rawPath: string): void {
  const norm = normalizeSteamappsPath(rawPath)
  if (norm && existsSync(norm)) paths.add(norm)
}

/** Извлекает пути из libraryfolders.vdf (все форматы Steam) */
export function extractPathsFromLibraryFoldersVdf(raw: string): string[] {
  const paths = new Set<string>()

  for (const match of raw.matchAll(/"path"\s+"((?:\\.|[^"\\])*)"/gi)) {
    const p = match[1].replace(/\\\\/g, '\\')
    if (p) paths.add(p)
  }

  for (const match of raw.matchAll(/"path"\s+"(\\\\[^"]+)"/gi)) {
    const p = match[1].replace(/\\\\/g, '\\')
    if (p) paths.add(p)
  }

  return [...paths]
}

export async function readLibraryPathsFromSteamInstall(steamPath: string): Promise<string[]> {
  const paths = new Set<string>()
  tryAddLibraryPath(paths, join(steamPath, 'steamapps'))

  const vdfFiles = [
    join(steamPath, 'config', 'libraryfolders.vdf'),
    join(steamPath, 'steamapps', 'libraryfolders.vdf')
  ]

  for (const vdfPath of vdfFiles) {
    if (!existsSync(vdfPath)) continue
    try {
      const raw = await readFile(vdfPath, 'utf-8')
      for (const p of extractPathsFromLibraryFoldersVdf(raw)) {
        tryAddLibraryPath(paths, p)
      }
    } catch {
      /* ignore unreadable vdf */
    }
  }

  return [...paths]
}

export async function getSteamPathFromRegistry(): Promise<string | null> {
  if (process.platform !== 'win32') return null
  const entry = await queryRegistryKey('HKCU\\Software\\Valve\\Steam')
  if (!entry) return null
  const p = entry.values.SteamPath ?? entry.values.InstallPath
  if (p && existsSync(join(p, 'steam.exe'))) return p.replace(/\//g, '\\')
  return null
}

/** Типовые расположения Steam Library на других дисках */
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
      if (existsSync(dir)) found.add(normalize(dir))
    }
  }

  return [...found]
}

export async function resolveSteamLibraries(settings: AppSettings): Promise<SteamLibrariesInfo> {
  const steamPath = await resolveSteamClientPath(settings)

  const manualPaths: string[] = []
  for (const raw of settings.steamLibraryPaths ?? []) {
    const norm = normalizeSteamappsPath(raw)
    if (norm && existsSync(norm)) manualPaths.push(norm)
  }

  const autoSet = new Set<string>()

  if (steamPath) {
    const fromInstall = await readLibraryPathsFromSteamInstall(steamPath)
    fromInstall.forEach((p) => autoSet.add(p))
  }

  const hasManual = manualPaths.length > 0
  if (!hasManual && settings.features?.discoverSteamOnAllDrives !== false) {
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
  const clientPath = steamPath?.trim() && existsSync(join(steamPath.trim(), 'steam.exe'))
    ? steamPath.trim()
    : undefined

  return resolveSteamLibraries({
    preferSteamProtocol: true,
    discordEnabled: false,
    watchEnabled: true,
    watchSteamLibraries: true,
    steamPath: clientPath,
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
      discoverSteamOnAllDrives: discoverAllDrives,
      pruneMissingSteamGames: false
    }
  })
}
