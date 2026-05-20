import type { LibraryData } from '../../../shared/types'
import { TodayQueue } from './TodayQueue'
import type { Game } from '../../../shared/types'

export type View = 'all' | 'favorites' | 'random'

interface Props {
  data: LibraryData
  view: View
  onViewChange: (view: View) => void
  onStats: () => void
  onLaunch: (game: Game, profileId?: string) => void
  onTodayRemove: (gameId: string) => void
  onTodayAddSlot: () => void
}

export function Sidebar({
  data,
  view,
  onViewChange,
  onStats,
  onLaunch,
  onTodayRemove,
  onTodayAddSlot
}: Props) {
  const visibleCount = data.games.filter((g) => !g.hidden).length
  const favCount = data.games.filter((g) => g.favorite).length

  return (
    <nav className="sidebar">
      <div className="logo">
        GLM
        <span>Game Library</span>
      </div>

      <TodayQueue
        queueIds={data.todayQueue}
        games={data.games}
        onLaunch={onLaunch}
        onRemove={onTodayRemove}
        onAddSlot={onTodayAddSlot}
      />

      <div className="sidebar-scroll">
        <div className="nav-section">Библиотека</div>
        <button
          type="button"
          className={`nav-btn ${view === 'all' ? 'active' : ''}`}
          onClick={() => onViewChange('all')}
        >
          Все игры
          <span className="badge">{visibleCount}</span>
        </button>
        <button
          type="button"
          className={`nav-btn ${view === 'favorites' ? 'active' : ''}`}
          onClick={() => onViewChange('favorites')}
        >
          Избранное
          <span className="badge">{favCount}</span>
        </button>

        <button type="button" className="nav-btn" onClick={onStats}>
          Статистика
        </button>
      </div>
    </nav>
  )
}
