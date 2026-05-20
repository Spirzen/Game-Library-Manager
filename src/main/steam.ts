import { readdir, readFile } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { v4 as uuidv4 } from 'uuid'
import { readLibraryPathsFromSteamInstall } from './steamPaths'
import type { Game } from '../shared/types'

/** Как в steam_random_launcher.py — только appid и name из .acf */
export function parseAcfMinimal(content: string): {
  appid?: string
  name?: string
  installdir?: string
  stateflags?: string
} {
  return {
    appid: content.match(/"appid"\s+"(\d+)"/i)?.[1],
    name: content.match(/"name"\s+"([^"]+)"/i)?.[1],
    installdir: content.match(/"installdir"\s+"([^"]+)"/i)?.[1],
    stateflags: content.match(/"StateFlags"\s+"(\d+)"/i)?.[1] ?? content.match(/"stateflags"\s+"(\d+)"/i)?.[1]
  }
}

export function detectSteamPath(): string | null {
  const candidates = [
    process.env['ProgramFiles(x86)'] && join(process.env['ProgramFiles(x86)']!, 'Steam'),
    process.env.ProgramFiles && join(process.env.ProgramFiles, 'Steam'),
    'C:\\Program Files (x86)\\Steam',
    'C:\\Program Files\\Steam'
  ].filter(Boolean) as string[]

  for (const p of candidates) {
    if (existsSync(join(p, 'steam.exe'))) return p
  }
  return null
}

export type SteamGameDraft = Omit<Game, 'id' | 'addedAt'>

export interface SteamScanStats {
  scannedManifests: number
  skippedNotInstalled: number
  importedViaSteamProtocol: number
}

function shouldIncludeManifest(
  acf: ReturnType<typeof parseAcfMinimal>,
  libPath: string,
  fastImport: boolean
): { ok: boolean; installDir: string } {
  const installdir = acf.installdir
  const installDir = installdir ? join(libPath, 'common', installdir) : libPath

  if (fastImport) {
    if (acf.stateflags === '0') return { ok: false, installDir }
    return { ok: true, installDir }
  }

  if (!installdir) return { ok: false, installDir }
  if (acf.stateflags === '0') return { ok: false, installDir }
  if (!existsSync(installDir)) return { ok: false, installDir }
  return { ok: true, installDir }
}

/**
 * Быстрый скан: только appmanifest_*.acf, запуск через steam:// (без обхода папок игр).
 */
export async function scanAllSteamGames(
  libraryPaths: string[],
  steamClientPath?: string | null,
  options?: { fastImport?: boolean }
): Promise<{
  byAppId: Map<string, SteamGameDraft>
  libraryPaths: string[]
  stats: SteamScanStats
}> {
  const fastImport = options?.fastImport !== false
  const byAppId = new Map<string, SteamGameDraft>()
  const stats: SteamScanStats = {
    scannedManifests: 0,
    skippedNotInstalled: 0,
    importedViaSteamProtocol: 0
  }

  const steamExe =
    steamClientPath && existsSync(join(steamClientPath, 'steam.exe'))
      ? join(steamClientPath, 'steam.exe')
      : null

  for (const libPath of libraryPaths) {
    let files: string[]
    try {
      files = await readdir(libPath)
    } catch {
      continue
    }

    const manifests = files.filter((f) => f.startsWith('appmanifest_') && f.endsWith('.acf'))

    for (const manifest of manifests) {
      stats.scannedManifests++
      let raw: string
      try {
        raw = await readFile(join(libPath, manifest), 'utf-8')
      } catch {
        continue
      }

      const acf = parseAcfMinimal(raw)
      const appId = acf.appid
      const name = acf.name

      if (!appId || !name) continue

      const { ok, installDir } = shouldIncludeManifest(acf, libPath, fastImport)
      if (!ok) {
        stats.skippedNotInstalled++
        continue
      }

      stats.importedViaSteamProtocol++

      const profileId = uuidv4()
      byAppId.set(appId, {
        name,
        executablePath: steamExe ?? '',
        installDir,
        source: 'steam',
        steamAppId: appId,
        favorite: false,
        hidden: false,
        status: 'backlog',
        collectionIds: [],
        rating: 0,
        tags: [],
        launchProfiles: [
          {
            id: profileId,
            name: 'Steam',
            useSteamLaunch: true
          }
        ],
        defaultProfileId: profileId,
        playTimeMinutes: 0,
        playSessions: 0
      })
    }
  }

  return { byAppId, libraryPaths, stats }
}

interface FolderCandidate {
  name: string
  executablePath: string
  installDir: string
  score: number
}

export async function scanFolderForGames(
  folderPath: string
): Promise<Omit<Game, 'id' | 'addedAt'>[]> {
  const skip = [
    'unins000',
    'uninstall',
    'setup',
    'vcredist',
    'dxsetup',
    'dotnet',
    'redist',
    'launcher',
    'crashreport',
    'easyanticheat',
    'battleye'
  ]

  const candidates: FolderCandidate[] = []

  async function walk(dir: string, depth: number): Promise<void> {
    if (depth > 6) return
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }

    for (const entry of entries) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
          await walk(full, depth + 1)
        }
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.exe')) {
        const lower = entry.name.toLowerCase()
        if (skip.some((s) => lower.includes(s))) continue

        const pathLower = full.toLowerCase()
        let score = 0
        if (pathLower.includes('win64')) score += 25
        if (pathLower.includes('binaries')) score += 20
        if (pathLower.includes('\\bin\\')) score += 10

        candidates.push({
          name: entry.name.replace(/\.exe$/i, ''),
          executablePath: full,
          installDir: dir,
          score
        })
      }
    }
  }

  await walk(folderPath, 0)

  const bestByDir = new Map<string, FolderCandidate>()
  for (const c of candidates) {
    const prev = bestByDir.get(c.installDir)
    if (!prev || c.score > prev.score) bestByDir.set(c.installDir, c)
  }

  return [...bestByDir.values()].map((c) => ({
    name: c.name,
    executablePath: c.executablePath,
    installDir: c.installDir,
    source: 'folder' as const,
    favorite: false,
    hidden: false,
    status: 'backlog' as const,
    collectionIds: [],
    rating: 0,
    tags: [],
    launchProfiles: [],
    playTimeMinutes: 0,
    playSessions: 0
  }))
}
