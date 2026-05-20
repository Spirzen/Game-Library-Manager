import { useCallback, useEffect, useState } from 'react'
import type { Collection, Game, LibraryData } from '../../../shared/types'

export function useLibrary() {
  const [data, setData] = useState<LibraryData>({ games: [], collections: [] })
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const lib = await window.api.getLibrary()
    setData(lib)
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const addGame = useCallback(async (partial: Omit<Game, 'id' | 'addedAt'>) => {
    const game = await window.api.addGame(partial)
    setData((d) => ({ ...d, games: [...d.games, game] }))
    return game
  }, [])

  const updateGame = useCallback(async (game: Game) => {
    const updated = await window.api.updateGame(game)
    setData((d) => ({
      ...d,
      games: d.games.map((g) => (g.id === updated.id ? updated : g))
    }))
    return updated
  }, [])

  const removeGame = useCallback(async (id: string) => {
    await window.api.removeGame(id)
    setData((d) => ({
      ...d,
      games: d.games.filter((g) => g.id !== id)
    }))
  }, [])

  const launchGame = useCallback(async (id: string, profileId?: string) => {
    const updated = await window.api.launchGame(id, profileId)
    setData((d) => ({
      ...d,
      games: d.games.map((g) => (g.id === updated.id ? updated : g))
    }))
    return updated
  }, [])

  const toggleFavorite = useCallback(
    async (game: Game) => {
      await updateGame({ ...game, favorite: !game.favorite })
    },
    [updateGame]
  )

  const addCollection = useCallback(async (name: string, color: string) => {
    const collection: Collection = {
      id: crypto.randomUUID(),
      name,
      color,
      createdAt: Date.now()
    }
    let next!: LibraryData
    setData((d) => {
      next = { ...d, collections: [...d.collections, collection] }
      return next
    })
    await window.api.saveLibrary(next)
    return collection
  }, [])

  const toggleGameCollection = useCallback(
    async (game: Game, collectionId: string) => {
      const has = game.collectionIds.includes(collectionId)
      const collectionIds = has
        ? game.collectionIds.filter((c) => c !== collectionId)
        : [...game.collectionIds, collectionId]
      await updateGame({ ...game, collectionIds })
    },
    [updateGame]
  )

  const getGameById = useCallback(
    (id: string) => data.games.find((g) => g.id === id) ?? null,
    [data.games]
  )

  return {
    data,
    loading,
    refresh,
    addGame,
    updateGame,
    removeGame,
    launchGame,
    toggleFavorite,
    addCollection,
    toggleGameCollection,
    getGameById
  }
}
