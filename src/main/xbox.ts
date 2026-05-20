import { readdir, readFile } from 'fs/promises'
import { join, normalize } from 'path'
import { existsSync } from 'fs'
import { createStoreDraft, findMainExecutable, type StoreGameDraft } from './scanUtils'
import { queryRegistryChildren } from './registry'

function xboxGamesRoots(): string[] {
  const roots = new Set<string>()
  roots.add('C:\\XboxGames')

  for (const letter of 'DEFGHIJKLMNOPQRSTUVWXYZ') {
    const p = `${letter}:\\XboxGames`
    if (existsSync(p)) roots.add(p)
  }

  const local = process.env.LOCALAPPDATA
  if (local) {
    const alt = join(local, 'Microsoft', 'XboxGames')
    if (existsSync(alt)) roots.add(alt)
  }

  return [...roots]
}

function resolveXboxInstallRoot(contentDir: string): string {
  const parent = join(contentDir, '..')
  const parentName = parent.split(/[/\\]/).pop()?.toLowerCase()
  if (parentName && parentName !== 'xboxgames') return parent
  return contentDir
}

function parseMicrosoftGameConfig(xml: string, contentDir: string): {
  name: string
  exe?: string
  titleId?: string
} | null {
  const titleId =
    xml.match(/<TitleId[^>]*>([^<]+)<\/TitleId>/i)?.[1]?.trim() ??
    xml.match(/<PackageIdentifier[^>]*>([^<]+)<\/PackageIdentifier>/i)?.[1]?.trim()

  const exeRel =
    xml.match(/<ExecutablePath[^>]*>([^<]+)<\/ExecutablePath>/i)?.[1]?.trim() ??
    xml.match(/<RelativeExecutablePath[^>]*>([^<]+)<\/RelativeExecutablePath>/i)?.[1]?.trim()

  const displayName = xml.match(/<DisplayName[^>]*>([^<]+)<\/DisplayName>/i)?.[1]?.trim()

  const folderName = contentDir.split(/[/\\]/).filter(Boolean)
  const contentIdx = folderName.findIndex((p) => p.toLowerCase() === 'content')
  const gameName =
    displayName ??
    (contentIdx > 0 ? folderName[contentIdx - 1] : folderName[folderName.length - 1] ?? 'Xbox Game')

  let exe: string | undefined
  if (exeRel) {
    const rel = exeRel.replace(/\//g, '\\')
    const installRoot = resolveXboxInstallRoot(contentDir)
    const candidates = [
      normalize(join(contentDir, rel)),
      normalize(join(contentDir, '..', rel)),
      normalize(join(installRoot, rel))
    ]
    exe = candidates.find((p) => existsSync(p))
  }

  return { name: gameName, exe: exe && existsSync(exe) ? exe : undefined, titleId }
}

async function scanConfigAt(configPath: string): Promise<StoreGameDraft | null> {
  const contentDir = join(configPath, '..')
  const installRoot = resolveXboxInstallRoot(contentDir)

  let raw: string
  try {
    raw = await readFile(configPath, 'utf-8')
  } catch {
    return null
  }

  const parsed = parseMicrosoftGameConfig(raw, contentDir)
  if (!parsed) return null

  const exe =
    parsed.exe ?? (await findMainExecutable(installRoot, parsed.name)) ?? undefined
  if (!exe) return null

  return createStoreDraft({
    name: parsed.name,
    executablePath: exe,
    installDir: installRoot,
    source: 'xbox',
    xboxTitleId: parsed.titleId,
    xboxConfigPath: configPath
  })
}

async function findMicrosoftGameConfigs(root: string, depth: number): Promise<string[]> {
  if (depth > 5) return []
  const found: string[] = []
  let entries
  try {
    entries = await readdir(root, { withFileTypes: true })
  } catch {
    return []
  }

  for (const e of entries) {
    const full = join(root, e.name)
    if (e.isDirectory()) {
      found.push(...(await findMicrosoftGameConfigs(full, depth + 1)))
    } else if (e.isFile() && e.name.toLowerCase() === 'microsoftgame.config') {
      found.push(full)
    }
  }
  return found
}

async function scanXboxGamesFolders(): Promise<StoreGameDraft[]> {
  const games: StoreGameDraft[] = []
  const seen = new Set<string>()

  for (const root of xboxGamesRoots()) {
    const configs = await findMicrosoftGameConfigs(root, 0)
    for (const configPath of configs) {
      const draft = await scanConfigAt(configPath)
      if (!draft) continue
      const key = draft.xboxTitleId ?? draft.executablePath.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      games.push(draft)
    }
  }

  return games
}

async function scanXboxRegistry(): Promise<StoreGameDraft[]> {
  const games: StoreGameDraft[] = []
  const seen = new Set<string>()

  const keys = [
    'HKCU\\SOFTWARE\\Microsoft\\Gaming\\InstalledGames',
    'HKLM\\SOFTWARE\\Microsoft\\Gaming\\InstalledGames'
  ]

  for (const key of keys) {
    const entries = await queryRegistryChildren(key)
    for (const entry of entries) {
      const installDir =
        entry.values.InstallPath ??
        entry.values.installPath ??
        entry.values.InstallDirectory ??
        entry.values.Path
      const name =
        entry.values.DisplayName ??
        entry.values.Title ??
        entry.values.GameName ??
        entry.path.split('\\').pop()
      const titleId =
        entry.values.TitleId ??
        entry.values.TitleID ??
        entry.path.split('\\').pop()

      if (!installDir || !existsSync(installDir)) continue
      const gameName = name ?? 'Xbox Game'
      const exe = await findMainExecutable(installDir, gameName)
      if (!exe) continue

      const keyId = titleId ?? exe.toLowerCase()
      if (seen.has(keyId)) continue
      seen.add(keyId)

      games.push(
        createStoreDraft({
          name: gameName,
          executablePath: exe,
          installDir,
          source: 'xbox',
          xboxTitleId: titleId
        })
      )
    }
  }

  return games
}

export async function scanXboxInstalled(): Promise<StoreGameDraft[]> {
  const byExe = new Map<string, StoreGameDraft>()

  for (const g of [...(await scanXboxGamesFolders()), ...(await scanXboxRegistry())]) {
    const k = g.xboxTitleId ?? g.executablePath.toLowerCase()
    if (!byExe.has(k)) byExe.set(k, g)
  }

  return [...byExe.values()]
}
