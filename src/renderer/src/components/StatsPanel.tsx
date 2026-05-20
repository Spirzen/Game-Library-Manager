import { useEffect, useState } from 'react'
import type { LibraryStats } from '../../../shared/types'
import { GAME_SOURCE_LABELS, GAME_STATUS_LABELS, type GameSource, type GameStatus } from '../../../shared/types'
import { formatPlayTime } from '../utils/format'

interface Props {
  onClose: () => void
}

const STATUS_ORDER: GameStatus[] = ['playing', 'backlog', 'wishlist', 'completed', 'abandoned']
const SOURCE_ORDER: GameSource[] = ['steam', 'epic', 'gog', 'xbox', 'ubisoft', 'manual', 'folder']

export function StatsPanel({ onClose }: Props) {
  const [stats, setStats] = useState<LibraryStats | null>(null)

  useEffect(() => {
    window.api.getStats().then(setStats)
  }, [])

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <h2>Статистика библиотеки</h2>
        {!stats ? (
          <p className="detail-meta">Загрузка...</p>
        ) : (
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-value">{stats.visible}</span>
              <span className="stat-label">игр в библиотеке</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{formatPlayTime(stats.totalPlayTimeMinutes)}</span>
              <span className="stat-label">всего в игре</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{stats.totalSessions}</span>
              <span className="stat-label">сессий запуска</span>
            </div>
            <div className="stat-card">
              <span className="stat-value">{stats.favorites}</span>
              <span className="stat-label">в избранном</span>
            </div>
            <div className="stats-status-list">
              <h3>По статусу</h3>
              {STATUS_ORDER.map((s) => (
                <div key={s} className="stat-row">
                  <span>{GAME_STATUS_LABELS[s]}</span>
                  <span className="stat-row-val">{stats.byStatus[s] ?? 0}</span>
                </div>
              ))}
            </div>
            <div className="stats-status-list">
              <h3>По магазину</h3>
              {SOURCE_ORDER.map((s) => (
                <div key={s} className="stat-row">
                  <span>{GAME_SOURCE_LABELS[s]}</span>
                  <span className="stat-row-val">{stats.bySource[s] ?? 0}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Закрыть
          </button>
        </div>
      </div>
    </div>
  )
}
