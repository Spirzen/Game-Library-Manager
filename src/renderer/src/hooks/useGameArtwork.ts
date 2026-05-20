import { useEffect, useState } from 'react'
import type { Game } from '../../../shared/types'
import { enqueueArtworkRequest } from '../utils/artworkQueue'

const cache = new Map<string, string>()

export function useGameArtwork(game: Game | null, enabled = true): string | null {
  const [src, setSrc] = useState<string | null>(() =>
    game?.id ? (cache.get(game.id) ?? null) : null
  )

  useEffect(() => {
    if (!enabled || !game?.id) {
      if (!enabled && !cache.has(game?.id ?? '')) setSrc(null)
      return
    }
    if (game.coverPath?.startsWith('data:')) {
      cache.set(game.id, game.coverPath)
      setSrc(game.coverPath)
      return
    }
    const cached = cache.get(game.id)
    if (cached) {
      setSrc(cached)
      return
    }

    let cancelled = false
    enqueueArtworkRequest(() => window.api.getGameArtwork(game.id)).then((url) => {
      if (cancelled || !url) return
      cache.set(game.id, url)
      setSrc(url)
    })
    return () => {
      cancelled = true
    }
  }, [enabled, game?.id, game?.executablePath, game?.coverPath, game?.igdbCoverUrl])

  return src
}
