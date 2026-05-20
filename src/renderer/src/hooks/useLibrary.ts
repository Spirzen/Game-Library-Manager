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

  const persist = useCallback(async (next: LibraryData) => {
    setData(next)
    await window.api.saveLibrary(next)
  }, [])

  const addGame = useCallback(
    async (partial: Omit<Game, 'id' | 'addedAt'>) => {
      const game = await window.api.addGame(partial)
      setData((d) => ({ ...d, games: [...d.games, game] }))
      return game
    },
    []
  )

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
    await window.api.launchGame(id, profileId)
    await refresh()
  }, [refresh])

  const toggleFavorite = useCallback(
    async (game: Game) => {
      await updateGame({ ...game, favorite: !game.favorite })
    },
    [updateGame]
  )

  const addCollection = useCallback(
    async (name: string, color: string) => {
      const collection: Collection = {
        id: crypto.randomUUID(),
        name,
        color,
        createdAt: Date.now()
      }
      const next = { ...data, collections: [...data.collections, collection] }
      await persist(next)
      return collection
    },
    [data, persist]
  )

  const removeCollection = useCallback(
    async (id: string) => {
      const next: LibraryData = {
        collections: data.collections.filter((c) => c.id !== id),
        games: data.games.map((g) => ({
          ...g,
          collectionIds: g.collectionIds.filter((cid) => cid !== id)
        }))
      }
      await persist(next)
    },
    [data, persist]
  )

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
    removeCollection,
    toggleGameCollection,
    persist,
    getGameById
  }
}
