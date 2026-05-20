import { useMemo, useState } from 'react'
import { filterGamesForRandom } from '../../../shared/randomFilters'
import type { Game, RandomFilters } from '../../../shared/types'
import { RandomWheel, useWheelSpin } from './RandomWheel'

interface Props {
  games: Game[]
  result: Game | null
  collections: { id: string; name: string }[]
  onSpin: (filters: RandomFilters) => Promise<Game | null>
  onLaunch: () => void
  onClose: () => void
}

function buildWheelSegments(pool: Game[], winner: Game): Game[] {
  const max = Math.min(12, pool.length)
  const others = pool.filter((g) => g.id !== winner.id)
  const picked: Game[] = [winner]
  const shuffled = [...others].sort(() => Math.random() - 0.5)
  for (const g of shuffled) {
    if (picked.length >= max) break
    picked.push(g)
  }
  return picked.sort(() => Math.random() - 0.5)
}

export function RandomOverlay({ games, result, collections, onSpin, onLaunch, onClose }: Props) {
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [collectionId, setCollectionId] = useState('')
  const [minDays, setMinDays] = useState(0)
  const [excludeRecent, setExcludeRecent] = useState(true)
  const [wheelSegments, setWheelSegments] = useState<Game[]>([])
  const [isRolling, setIsRolling] = useState(false)
  const { rotation, spinning, spinToWinner } = useWheelSpin()

  const buildFilters = (): RandomFilters => ({
    favoritesOnly,
    collectionId: collectionId || null,
    minDaysSincePlay: minDays > 0 ? minDays : undefined,
    excludeRecentHours: excludeRecent ? 24 : undefined,
    excludeHidden: true
  })

  const pool = useMemo(() => filterGamesForRandom(games, buildFilters()), [
    games,
    favoritesOnly,
    collectionId,
    minDays,
    excludeRecent
  ])

  const handleSpin = async () => {
    if (isRolling) return
    const filters = buildFilters()
    const previewPool = filterGamesForRandom(games, filters)
    if (!previewPool.length) return

    setIsRolling(true)
    const winner = await onSpin(filters)
    if (!winner) {
      setIsRolling(false)
      return
    }

    const segments = buildWheelSegments(previewPool, winner)
    setWheelSegments(segments)
    const idx = segments.findIndex((g) => g.id === winner.id)
    await spinToWinner(segments.length, idx >= 0 ? idx : 0)
    setIsRolling(false)
  }

  return (
    <div className="random-overlay">
      <button type="button" className="random-close btn btn-icon" onClick={onClose}>
        ✕
      </button>
      <p className="random-title">Колесо фортуны</p>

      <RandomWheel pool={wheelSegments.length ? wheelSegments : pool.slice(0, 12)} spinning={spinning} rotation={rotation} />

      <div className="random-filters">
        <label className="filter-check">
          <input
            type="checkbox"
            checked={favoritesOnly}
            onChange={(e) => setFavoritesOnly(e.target.checked)}
          />
          Только избранное
        </label>
        <label className="filter-check">
          <input
            type="checkbox"
            checked={excludeRecent}
            onChange={(e) => setExcludeRecent(e.target.checked)}
          />
          Исключить за 24 ч
        </label>
        <label className="filter-row">
          <span>Коллекция</span>
          <select
            className="sort-select"
            value={collectionId}
            onChange={(e) => setCollectionId(e.target.value)}
          >
            <option value="">Все</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-row">
          <span>Не играл (дней)</span>
          <input
            type="number"
            min={0}
            max={365}
            value={minDays}
            onChange={(e) => setMinDays(Number(e.target.value))}
            className="filter-num"
          />
        </label>
        <button
          type="button"
          className="btn btn-primary"
          disabled={isRolling || spinning || !pool.length}
          onClick={handleSpin}
        >
          {isRolling || spinning ? 'Крутим...' : '🎲 Крутить'}
        </button>
      </div>

      {result && !spinning && !isRolling && (
        <>
          <p className="random-name">{result.name}</p>
          <div className="random-actions">
            <button type="button" className="btn btn-primary" onClick={onLaunch}>
              ▶ Запустить
            </button>
            <button type="button" className="btn" onClick={handleSpin}>
              🎲 Ещё раз
            </button>
          </div>
        </>
      )}

      <p className="random-hint">Ctrl+R · глобально Ctrl+Alt+R</p>
    </div>
  )
}
