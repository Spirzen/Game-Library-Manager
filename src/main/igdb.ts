import type { AppSettings } from '../shared/types'

export interface IgdbEnrichment {
  igdbId: number
  summary?: string
  releaseYear?: number
  genres: string[]
  igdbCoverUrl?: string
}

let tokenCache: { accessToken: string; expiresAt: number } | null = null

async function getAccessToken(settings: AppSettings): Promise<string | null> {
  const clientId = settings.igdbClientId?.trim()
  const clientSecret = settings.igdbClientSecret?.trim()
  if (!clientId || !clientSecret) return null

  const now = Date.now()
  if (tokenCache && tokenCache.expiresAt > now + 60_000) {
    return tokenCache.accessToken
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'client_credentials'
  })

  const res = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  })

  if (!res.ok) return null

  const json = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!json.access_token) return null

  const expiresIn = (json.expires_in ?? 3600) * 1000
  tokenCache = { accessToken: json.access_token, expiresAt: now + expiresIn }
  return json.access_token
}

export async function enrichGameFromIgdb(
  gameName: string,
  settings: AppSettings
): Promise<IgdbEnrichment | null> {
  const clientId = settings.igdbClientId?.trim()
  const token = await getAccessToken(settings)
  if (!clientId || !token) return null

  const query = `search "${gameName.replace(/"/g, '')}"; fields name,summary,first_release_date,cover.url,genres.name; limit 1;`

  const res = await fetch('https://api.igdb.com/v4/games', {
    method: 'POST',
    headers: {
      'Client-ID': clientId,
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'text/plain'
    },
    body: query
  })

  if (!res.ok) return null

  const rows = (await res.json()) as Array<{
    id?: number
    summary?: string
    first_release_date?: number
    cover?: { url?: string }
    genres?: Array<{ name?: string }>
  }>

  const row = rows[0]
  if (!row?.id) return null

  const coverUrl = row.cover?.url
    ? row.cover.url.startsWith('//')
      ? `https:${row.cover.url}`
      : row.cover.url
    : undefined

  const genres = (row.genres ?? []).map((g) => g.name).filter(Boolean) as string[]

  const releaseYear = row.first_release_date
    ? new Date(row.first_release_date * 1000).getFullYear()
    : undefined

  return {
    igdbId: row.id,
    summary: row.summary,
    releaseYear,
    genres,
    igdbCoverUrl: coverUrl
  }
}
