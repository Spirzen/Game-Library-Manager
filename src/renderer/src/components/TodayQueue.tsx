import type { Game } from '../../../shared/types'
import { useGameArtwork } from '../hooks/useGameArtwork'

interface Props {
  queueIds: string[]
  games: Game[]
  onLaunch: (game: Game, profileId?: string) => void
  onRemove: (gameId: string) => void
  onAddSlot: () => void
}

function QueueSlot({
  game,
  onLaunch,
  onRemove
}: {
  game: Game
  onLaunch: () => void
  onRemove: () => void
}) {
  const art = useGameArtwork(game)
  return (
    <div className="today-slot filled">
      <div className="today-slot-cover">
        {art ? <img src={art} alt="" /> : <span>{game.name.charAt(0)}</span>}
      </div>
      <p className="today-slot-name" title={game.name}>
        {game.name}
      </p>
      <div className="today-slot-actions">
        <button type="button" className="btn btn-primary" onClick={onLaunch}>
          ▶
        </button>
        <button type="button" className="btn btn-icon" onClick={onRemove}>
          ✕
        </button>
      </div>
    </div>
  )
}

export function TodayQueue({ queueIds, games, onLaunch, onRemove, onAddSlot }: Props) {
  const slots = [0, 1, 2].map((i) => {
    const id = queueIds[i]
    return id ? games.find((g) => g.id === id) : null
  })

  return (
    <div className="today-queue">
      <div className="nav-section">Сегодня вечером</div>
      <div className="today-slots">
        {slots.map((game, i) =>
          game ? (
            <QueueSlot
              key={game.id}
              game={game}
              onLaunch={() =>
                onLaunch(game, game.defaultProfileId ?? game.launchProfiles[0]?.id)
              }
              onRemove={() => onRemove(game.id)}
            />
          ) : (
            <button key={`empty-${i}`} type="button" className="today-slot empty" onClick={onAddSlot}>
              <span>+</span>
              <span className="today-empty-label">Слот {i + 1}</span>
            </button>
          )
        )}
      </div>
    </div>
  )
}
