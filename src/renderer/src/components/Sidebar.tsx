import type { Collection, Game, GameStatus, LibraryData, StoreIntegrations } from '../../../shared/types'
import { STORE_INTEGRATION_LABELS } from '../../../shared/types'
import { GAME_STATUS_LABELS } from '../../../shared/types'
import { TodayQueue } from './TodayQueue'

export type View = 'all' | 'favorites' | 'collection' | 'random'

interface Props {
  data: LibraryData
  view: View
  activeCollectionId: string | null
  statusFilter: GameStatus | null
  tagFilter: string | null
  allTags: string[]
  newCollectionName: string
  onViewChange: (view: View, collectionId?: string | null) => void
  onStatusFilterChange: (status: GameStatus | null) => void
  onTagFilterChange: (tag: string | null) => void
  onNewCollectionNameChange: (name: string) => void
  onCreateCollection: () => void
  onRandom: () => void
  onBigPicture: () => void
  onStats: () => void
  onAddGame: () => void
  onScanFolder: () => void
  onSteamImport: () => void
  onEpicImport: () => void
  onGogImport: () => void
  onXboxImport: () => void
  onUbisoftImport: () => void
  onImportAll: () => void
  onExportBackup: () => void
  onImportBackup: () => void
  onSettings: () => void
  integrations: StoreIntegrations
  onLaunch: (game: Game, profileId?: string) => void
  onTodayRemove: (gameId: string) => void
  onTodayAddSlot: () => void
}

export function Sidebar({
  data,
  view,
  activeCollectionId,
  statusFilter,
  tagFilter,
  allTags,
  newCollectionName,
  onViewChange,
  onStatusFilterChange,
  onTagFilterChange,
  onNewCollectionNameChange,
  onCreateCollection,
  onRandom,
  onBigPicture,
  onStats,
  onAddGame,
  onScanFolder,
  onSteamImport,
  onEpicImport,
  onGogImport,
  onXboxImport,
  onUbisoftImport,
  onImportAll,
  onExportBackup,
  onImportBackup,
  onSettings,
  integrations,
  onLaunch,
  onTodayRemove,
  onTodayAddSlot
}: Props) {
  return (
    <nav className="sidebar">
      <div className="sidebar-top">
        <div className="logo">
          GLM
          <span>Game Library</span>
        </div>
        <button
          type="button"
          className="btn btn-icon sidebar-settings-btn"
          title="Настройки"
          onClick={onSettings}
        >
          ⚙
        </button>
      </div>

      <TodayQueue
        queueIds={data.todayQueue}
        games={data.games}
        onLaunch={onLaunch}
        onRemove={onTodayRemove}
        onAddSlot={onTodayAddSlot}
      />

      <div className="nav-section">Библиотека</div>
      <button
        type="button"
        className={`nav-btn ${view === 'all' && !statusFilter && !tagFilter ? 'active' : ''}`}
        onClick={() => {
          onStatusFilterChange(null)
          onTagFilterChange(null)
          onViewChange('all', null)
        }}
      >
        Все игры
        <span className="badge">{data.games.filter((g) => !g.hidden).length}</span>
      </button>
      <button
        type="button"
        className={`nav-btn ${view === 'favorites' ? 'active' : ''}`}
        onClick={() => {
          onStatusFilterChange(null)
          onTagFilterChange(null)
          onViewChange('favorites', null)
        }}
      >
        ★ Избранное
        <span className="badge">{data.games.filter((g) => g.favorite).length}</span>
      </button>

      <div className="nav-section">Статус</div>
      {(Object.keys(GAME_STATUS_LABELS) as GameStatus[]).map((s) => (
        <button
          key={s}
          type="button"
          className={`nav-btn ${statusFilter === s ? 'active' : ''}`}
          onClick={() => {
            onTagFilterChange(null)
            onStatusFilterChange(statusFilter === s ? null : s)
            onViewChange('all', null)
          }}
        >
          {GAME_STATUS_LABELS[s]}
          <span className="badge">{data.games.filter((g) => g.status === s).length}</span>
        </button>
      ))}

      {allTags.length > 0 && (
        <>
          <div className="nav-section">Теги</div>
          <div className="tag-nav-list">
            {allTags.map((tag) => {
              const count = data.games.filter(
                (g) => !g.hidden && (g.tags ?? []).some((t) => t.toLowerCase() === tag.toLowerCase())
              ).length
              return (
                <button
                  key={tag}
                  type="button"
                  className={`nav-btn tag-nav-btn ${tagFilter?.toLowerCase() === tag.toLowerCase() ? 'active' : ''}`}
                  onClick={() => {
                    onStatusFilterChange(null)
                    onTagFilterChange(tagFilter?.toLowerCase() === tag.toLowerCase() ? null : tag)
                    onViewChange('all', null)
                  }}
                >
                  #{tag}
                  <span className="badge">{count}</span>
                </button>
              )
            })}
          </div>
        </>
      )}

      <div className="nav-section">Коллекции</div>
      {data.collections.map((c: Collection) => (
        <button
          key={c.id}
          type="button"
          className={`nav-btn ${view === 'collection' && activeCollectionId === c.id ? 'active' : ''}`}
          onClick={() => {
            onStatusFilterChange(null)
            onTagFilterChange(null)
            onViewChange('collection', c.id)
          }}
          style={{ borderLeftColor: c.color, borderLeftWidth: 3 }}
        >
          {c.name}
          <span className="badge">
            {data.games.filter((g) => g.collectionIds.includes(c.id)).length}
          </span>
        </button>
      ))}
      <div style={{ padding: '4px 8px', display: 'flex', gap: 4 }}>
        <input
          className="search"
          style={{ flex: 1, margin: 0, fontSize: '0.8rem', padding: '6px 8px' }}
          placeholder="Новая коллекция"
          value={newCollectionName}
          onChange={(e) => onNewCollectionNameChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onCreateCollection()}
        />
        <button type="button" className="btn btn-icon" onClick={onCreateCollection}>
          +
        </button>
      </div>

      <div className="nav-section">Режимы</div>
      <button type="button" className="nav-btn" onClick={onRandom}>
        🎲 Случайная игра
      </button>
      <button type="button" className="nav-btn" onClick={onBigPicture}>
        ▣ Big Picture
      </button>
      <button type="button" className="nav-btn" onClick={onStats}>
        📊 Статистика
      </button>

      <div className="nav-section">Импорт</div>
      <button type="button" className="nav-btn" onClick={onImportAll}>
        ↻ Все магазины
      </button>
      {(Object.keys(STORE_INTEGRATION_LABELS) as (keyof StoreIntegrations)[]).map((key) =>
        integrations[key] ? (
          <button
            key={key}
            type="button"
            className="nav-btn"
            onClick={
              key === 'steam'
                ? onSteamImport
                : key === 'epic'
                  ? onEpicImport
                  : key === 'gog'
                    ? onGogImport
                    : key === 'xbox'
                      ? onXboxImport
                      : onUbisoftImport
            }
          >
            {STORE_INTEGRATION_LABELS[key]}
          </button>
        ) : null
      )}

      <div className="sidebar-actions">
        <button type="button" className="btn btn-primary" onClick={onAddGame}>
          + Игра
        </button>
        <button type="button" className="btn" onClick={onScanFolder}>
          📁 Папка
        </button>
        <button type="button" className="btn" onClick={onExportBackup}>
          ↑ Экспорт JSON
        </button>
        <button type="button" className="btn" onClick={onImportBackup}>
          ↓ Импорт JSON
        </button>
        <button type="button" className="btn" onClick={onSettings}>
          ⚙ Настройки
        </button>
      </div>
    </nav>
  )
}
