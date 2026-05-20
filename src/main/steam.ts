import { readdir, readFile } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { v4 as uuidv4 } from 'uuid'
import { readLibraryPathsFromSteamInstall } from './steamPaths'
import type { Game } from '../shared/types'

/** Minimal VDF parser for Steam config files */
function parseVdf(content: string): Record<string, unknown> {
  const root: Record<string, unknown> = {}
  const stack: Array<Record<string, unknown>> = [root]
  let currentKey = ''

  const tokens = content
    .replace(/\/\/.*$/gm, '')
    .replace(/"([^"]*)"/g, '\0$1\0')
    .split('\0')
    .map((t) => t.trim())
    .filter(Boolean)

  for (const token of tokens) {
    if (token === '{') {
      const obj: Record<string, unknown> = {}
      if (currentKey) {
        stack[stack.length - 1][currentKey] = obj
        currentKey = ''
      }
      stack.push(obj)
    } else if (token === '}') {
      stack.pop()
    } else if (!currentKey) {
      currentKey = token
    } else {
      const parent = stack[stack.length - 1]
      if (parent[currentKey] === undefined) {
        parent[currentKey] = token
      } else {
        parent[currentKey] = token
      }
      currentKey = ''
    }
  }

  return root
}

function parseAcf(content: string): Record<string, string> {
  const result: Record<string, string> = {}
  const matches = content.matchAll(/"([^"]+)"\s+"([^"]*)"/g)
  for (const [, key, value] of matches) {
    result[key.toLowerCase()] = value
  }
  return result
}

/** StateFlags: 0 = не установлено */
function isInstalledAcf(acf: Record<string, string>, commonDir: string): boolean {
  if (existsSync(commonDir)) return true
  const state = acf.stateflags
  if (state === '0') return false
  return state !== undefined && state !== ''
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

/** @deprecated Используйте resolveSteamLibraries из steamPaths.ts */
export async function getSteamLibraryPaths(steamPath: string): Promise<string[]> {
  return readLibraryPathsFromSteamInstall(steamPath)
}

async function findMainExecutable(installDir: string, gameName: string): Promise<string | null> {
  const hardSkip = new Set([
    'unins000.exe',
    'uninstall.exe',
    'setup.exe',
    'vcredist',
    'dxsetup',
    'dotnet',
    'redist',
    'crashreporter.exe',
    'easyanticheat_eos',
    'easyanticheat',
    'battleye',
    'origin.exe',
    'uplay',
    'rockstar'
  ])

  async function walk(dir: string, depth: number): Promise<string[]> {
    if (depth > 6) return []
    const exes: string[] = []
    try {
      const entries = await readdir(dir, { withFileTypes: true })
      for (const e of entries) {
        const full = join(dir, e.name)
        if (e.isDirectory() && !e.name.startsWith('.')) {
          exes.push(...(await walk(full, depth + 1)))
        } else if (e.isFile() && e.name.toLowerCase().endsWith('.exe')) {
          const lower = e.name.toLowerCase()
          if (![...hardSkip].some((s) => lower.includes(s))) exes.push(full)
        }
      }
    } catch {
      /* ignore inaccessible dirs */
    }
    return exes
  }

  const all = await walk(installDir, 0)
  if (all.length === 0) return null

  const normalizedName = gameName.toLowerCase().replace(/[^a-z0-9]/g, '')
  const scored = all.map((exe) => {
    const base = exe.split(/[/\\]/).pop()!.toLowerCase().replace('.exe', '').replace(/[^a-z0-9]/g, '')
    const lower = exe.toLowerCase()
    let score = 0
    if (base === normalizedName) score += 100
    else if (base.includes(normalizedName) || normalizedName.includes(base)) score += 50
    if (lower.includes('win64')) score += 25
    if (lower.includes('binaries')) score += 20
    if (lower.includes('\\bin\\')) score += 10
    if (lower.endsWith('launcher.exe')) score -= 15
    if (lower.includes('crash')) score -= 40
    return { exe, score }
  })

  scored.sort((a, b) => b.score - a.score)
  return scored[0]?.exe ?? all[0]
}

export type SteamGameDraft = Omit<Game, 'id' | 'addedAt'>

export interface SteamScanStats {
  scannedManifests: number
  skippedNotInstalled: number
  importedViaSteamProtocol: number
}

export async function scanAllSteamGames(
  libraryPaths: string[],
  steamClientPath?: string | null
): Promise<{
  byAppId: Map<string, SteamGameDraft>
  libraryPaths: string[]
  stats: SteamScanStats
}> {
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
      const raw = await readFile(join(libPath, manifest), 'utf-8')
      const acf = parseAcf(raw)
      const appId = acf.appid
      const name = acf.name
      const installdir = acf.installdir

      if (!appId || !name || !installdir) continue

      const commonDir = join(libPath, 'common', installdir)
      if (!isInstalledAcf(acf, commonDir)) {
        stats.skippedNotInstalled++
        continue
      }

      const exe = await findMainExecutable(commonDir, name)
      const useSteamOnly = !exe
      const executablePath = exe ?? steamExe ?? commonDir

      if (useSteamOnly) stats.importedViaSteamProtocol++

      const profileId = uuidv4()
      byAppId.set(appId, {
        name,
        executablePath,
        installDir: commonDir,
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
            name: useSteamOnly ? 'Через Steam' : 'По умолчанию',
            executablePath: exe ?? undefined,
            useSteamLaunch: useSteamOnly ? true : undefined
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
