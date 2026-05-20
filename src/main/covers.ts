import { join } from 'path'
import { existsSync } from 'fs'
import type { Game } from '../shared/types'
import { fileToDataUrl, getExeIconDataUrl } from './icons'

const LOCAL_COVER_NAMES = [
  'cover.jpg',
  'cover.png',
  'poster.jpg',
  'poster.png',
  'folder.jpg',
  'header.jpg',
  'library_600x900.jpg'
]

export function findLocalCoverPath(installDir?: string): string | null {
  if (!installDir) return null
  for (const name of LOCAL_COVER_NAMES) {
    const p = join(installDir, name)
    if (existsSync(p)) return p
  }
  return null
}

async function fetchSteamGridCover(appId: string, apiKey: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://www.steamgriddb.com/api/v2/grids/steam/${appId}?dimensions=600x900`,
      { headers: { Authorization: `Bearer ${apiKey}` } }
    )
    if (!res.ok) return null
    const json = (await res.json()) as { data?: Array<{ url?: string }> }
    const url = json.data?.[0]?.url
    if (!url) return null
    const imgRes = await fetch(url)
    if (!imgRes.ok) return null
    const buf = Buffer.from(await imgRes.arrayBuffer())
    const mime = imgRes.headers.get('content-type') ?? 'image/png'
    return `data:${mime};base64,${buf.toString('base64')}`
  } catch {
    return null
  }
}

const artworkCache = new Map<string, string>()

export async function resolveGameArtwork(
  game: Game,
  steamGridApiKey?: string
): Promise<string | null> {
  const cacheKey = `${game.id}:${game.coverPath ?? ''}:${game.executablePath}`
  const hit = artworkCache.get(cacheKey)
  if (hit) return hit

  if (game.coverPath && existsSync(game.coverPath)) {
    const url = fileToDataUrl(game.coverPath)
    if (url) {
      artworkCache.set(cacheKey, url)
      return url
    }
  }

  const local = findLocalCoverPath(game.installDir)
  if (local) {
    const url = fileToDataUrl(local)
    if (url) {
      artworkCache.set(cacheKey, url)
      return url
    }
  }

  if (game.steamAppId && steamGridApiKey) {
    const remote = await fetchSteamGridCover(game.steamAppId, steamGridApiKey)
    if (remote) {
      artworkCache.set(cacheKey, remote)
      return remote
    }
  }

  if (game.igdbCoverUrl) {
    try {
      const imgRes = await fetch(game.igdbCoverUrl)
      if (imgRes.ok) {
        const buf = Buffer.from(await imgRes.arrayBuffer())
        const mime = imgRes.headers.get('content-type') ?? 'image/jpeg'
        const dataUrl = `data:${mime};base64,${buf.toString('base64')}`
        artworkCache.set(cacheKey, dataUrl)
        return dataUrl
      }
    } catch {
      /* fallback */
    }
  }

  const icon = await getExeIconDataUrl(game.executablePath)
  if (icon) artworkCache.set(cacheKey, icon)
  return icon
}
