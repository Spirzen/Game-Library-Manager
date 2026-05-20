import { useState } from 'react'
import type { Collection, Game, GameStatus } from '../../../shared/types'
import { GAME_STATUS_LABELS } from '../../../shared/types'
import { useGameArtwork } from '../hooks/useGameArtwork'
import { formatPlayTime } from '../utils/format'
import { StarRating } from './StarRating'
import { TagEditor } from './TagEditor'

interface Props {
  game: Game
  collections: Collection[]
  allTags: string[]
  onClose: () => void
  onLaunch: (profileId?: string) => void
  onEdit: () => void
  onProfiles: () => void
  onRemove: () => void
  onToggleFavorite: () => void
  onToggleCollection: (collectionId: string) => void
  onStatusChange: (status: GameStatus) => void
  onRatingChange: (rating: number) => void
  onTagsChange: (tags: string[]) => void
  onAddToToday: () => void
  igdbEnabled?: boolean
  onEnrichIgdb: () => Promise<void>
}

export function GameDetail({
  game,
  collections,
  allTags,
  onClose,
  onLaunch,
  onEdit,
  onProfiles,
  onRemove,
  onToggleFavorite,
  onToggleCollection,
  onStatusChange,
  onRatingChange,
  onTagsChange,
  onAddToToday,
  igdbEnabled = true,
  onEnrichIgdb
}: Props) {
  const artwork = useGameArtwork(game)
  const [profileId, setProfileId] = useState(
    game.defaultProfileId ?? game.launchProfiles[0]?.id ?? ''
  )
  const [enriching, setEnriching] = useState(false)

  const handleEnrich = async () => {
    setEnriching(true)
    try {
      await onEnrichIgdb()
    } finally {
      setEnriching(false)
    }
  }

  return (
    <aside className="detail-panel">
      <div className="detail-header-row">
        <button type="button" className="btn btn-icon" onClick={onClose}>
          ✕
        </button>
        <button type="button" className="btn btn-danger btn-sm" onClick={onRemove}>
          Удалить
        </button>
      </div>
      {artwork && (
        <div className="detail-cover">
          <img src={artwork} alt="" />
        </div>
      )}
      <h2>{game.name}</h2>

      <label className="detail-label">Оценка</label>
      <StarRating value={game.rating ?? 0} onChange={onRatingChange} />

      <label className="detail-label">Теги</label>
      <TagEditor tags={game.tags ?? []} suggestions={allTags} onChange={onTagsChange} compact />

      {game.releaseYear && <p className="detail-meta">Год: {game.releaseYear}</p>}
      {game.genres && game.genres.length > 0 && (
        <p className="detail-meta">Жанры: {game.genres.join(', ')}</p>
      )}
      {game.summary && <p className="detail-notes">{game.summary}</p>}

      <label className="detail-label">Статус</label>
      <select
        className="sort-select detail-select"
        value={game.status}
        onChange={(e) => onStatusChange(e.target.value as GameStatus)}
      >
        {(Object.keys(GAME_STATUS_LABELS) as GameStatus[]).map((s) => (
          <option key={s} value={s}>
            {GAME_STATUS_LABELS[s]}
          </option>
        ))}
      </select>

      {game.launchProfiles.length > 0 && (
        <>
          <label className="detail-label">Профиль запуска</label>
          <select
            className="sort-select detail-select"
            value={profileId}
            onChange={(e) => setProfileId(e.target.value)}
          >
            {game.launchProfiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.runAsAdmin ? ' [Admin]' : ''}
              </option>
            ))}
          </select>
        </>
      )}

      <p className="detail-meta">{game.executablePath}</p>
      {game.playTimeMinutes > 0 && (
        <p className="detail-meta">Время в игре: {formatPlayTime(game.playTimeMinutes)}</p>
      )}
      {game.lastPlayedAt && (
        <p className="detail-meta">
          Последний запуск: {new Date(game.lastPlayedAt).toLocaleString('ru')}
        </p>
      )}
      {game.notes && <p className="detail-notes">{game.notes}</p>}

      <div className="collection-chips">
        {collections.map((c) => {
          const on = game.collectionIds.includes(c.id)
          return (
            <span
              key={c.id}
              className={`chip ${on ? 'on' : ''}`}
              style={{ borderColor: c.color, color: c.color }}
              onClick={() => onToggleCollection(c.id)}
            >
              {c.name}
            </span>
          )
        })}
      </div>

      <div className="detail-actions">
        <button type="button" className="btn btn-primary" onClick={() => onLaunch(profileId || undefined)}>
          ▶ Запустить
        </button>
        {igdbEnabled && (
          <button type="button" className="btn" disabled={enriching} onClick={handleEnrich}>
            {enriching ? 'IGDB...' : '↻ Подтянуть из IGDB'}
          </button>
        )}
        <button type="button" className="btn" onClick={onProfiles}>
          ⚙ Профили запуска
        </button>
        <button type="button" className="btn" onClick={onAddToToday}>
          + В «Сегодня»
        </button>
        <button type="button" className="btn" onClick={onEdit}>
          ✎ Редактировать
        </button>
        <button type="button" className="btn" onClick={onToggleFavorite}>
          {game.favorite ? '★ Убрать из избранного' : '☆ В избранное'}
        </button>
      </div>
    </aside>
  )
}
