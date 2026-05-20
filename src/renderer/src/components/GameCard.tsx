import type { Game } from '../../../shared/types'
import { GAME_SOURCE_LABELS, GAME_STATUS_LABELS } from '../../../shared/types'
import { useGameArtwork } from '../hooks/useGameArtwork'
import { formatPlayTime } from '../utils/format'
import { StarRating } from './StarRating'

interface Props {
  game: Game
  onSelect: (game: Game) => void
  onLaunch: (game: Game) => void
  onToggleFavorite: (game: Game) => void
  onRemove: (game: Game) => void
  onContextMenu: (game: Game, e: React.MouseEvent) => void
}

export function GameCard({
  game,
  onSelect,
  onLaunch,
  onToggleFavorite,
  onRemove,
  onContextMenu
}: Props) {
  const artwork = useGameArtwork(game)
  const initial = game.name.charAt(0).toUpperCase()

  return (
    <article
      className={`game-card ${game.hidden ? 'game-card-hidden' : ''}`}
      onClick={() => onSelect(game)}
      onContextMenu={(e) => {
        e.preventDefault()
        onContextMenu(game, e)
      }}
    >
      <button
        type="button"
        className="game-card-remove"
        title="Удалить из библиотеки"
        onClick={(e) => {
          e.stopPropagation()
          onRemove(game)
        }}
      >
        ✕
      </button>
      <div className="game-card-cover">
        {artwork ? (
          <img src={artwork} alt="" />
        ) : (
          <span>{initial}</span>
        )}
        <span className="source-tag">{GAME_SOURCE_LABELS[game.source]}</span>
        <span className={`status-tag status-${game.status}`}>{GAME_STATUS_LABELS[game.status]}</span>
      </div>
      <div className="game-card-body">
        <div className="game-card-title" title={game.name}>
          {game.name}
        </div>
        <StarRating value={game.rating ?? 0} size="sm" />
        {game.tags && game.tags.length > 0 && (
          <div className="game-card-tags">
            {game.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="game-tag game-tag-mini">
                {tag}
              </span>
            ))}
            {game.tags.length > 3 && (
              <span className="game-tag game-tag-mini">+{game.tags.length - 3}</span>
            )}
          </div>
        )}
        {game.releaseYear && <div className="game-card-meta">{game.releaseYear}</div>}
        {game.playTimeMinutes > 0 && (
          <div className="game-card-meta">{formatPlayTime(game.playTimeMinutes)}</div>
        )}
        <div className="game-card-actions">
          <button
            type="button"
            className={`fav-btn ${game.favorite ? 'on' : ''}`}
            title={game.favorite ? 'Убрать из избранного' : 'В избранное'}
            onClick={(e) => {
              e.stopPropagation()
              onToggleFavorite(game)
            }}
          >
            ★
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={(e) => {
              e.stopPropagation()
              onLaunch(game)
            }}
          >
            Играть
          </button>
        </div>
      </div>
    </article>
  )
}
