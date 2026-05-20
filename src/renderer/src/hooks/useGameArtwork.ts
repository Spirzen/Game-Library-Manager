import { useEffect, useState } from 'react'
import type { Game } from '../../../shared/types'

const cache = new Map<string, string>()

export function useGameArtwork(game: Game | null): string | null {
  const [src, setSrc] = useState<string | null>(() =>
    game?.id ? (cache.get(game.id) ?? null) : null
  )

  useEffect(() => {
    if (!game?.id) {
      setSrc(null)
      return
    }
    if (game.coverPath?.startsWith('data:')) {
      setSrc(game.coverPath)
      return
    }
    const cached = cache.get(game.id)
    if (cached) {
      setSrc(cached)
      return
    }

    let cancelled = false
    window.api.getGameArtwork(game.id).then((url) => {
      if (cancelled || !url) return
      cache.set(game.id, url)
      setSrc(url)
    })
    return () => {
      cancelled = true
    }
  }, [game?.id, game?.executablePath, game?.coverPath, game?.igdbCoverUrl])

  return src
}
