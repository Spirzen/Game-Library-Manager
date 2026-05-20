import type { RefObject } from 'react'
import type { SortMode } from '../../../shared/types'

interface Props {
  title: string
  search: string
  searchRef?: RefObject<HTMLInputElement | null>
  sort: SortMode
  canRemove?: boolean
  onSearchChange: (q: string) => void
  onSortChange: (sort: SortMode) => void
  onAddGame: () => void
  onRemoveSelected?: () => void
  onRandom: () => void
  onBigPicture: () => void
  onSettings: () => void
}

export function Toolbar({
  title,
  search,
  searchRef,
  sort,
  canRemove,
  onSearchChange,
  onSortChange,
  onAddGame,
  onRemoveSelected,
  onRandom,
  onBigPicture,
  onSettings
}: Props) {
  return (
    <header className="toolbar">
      <h1>{title}</h1>
      <div className="toolbar-actions-group">
        <button type="button" className="btn btn-primary" onClick={onAddGame} title="Добавить игру">
          + Добавить
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={onRemoveSelected}
          disabled={!canRemove}
          title="Удалить выбранную игру"
        >
          Удалить
        </button>
      </div>
      <input
        ref={searchRef}
        className="search"
        placeholder="Поиск... (Ctrl+F)"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <select
        className="sort-select"
        value={sort}
        onChange={(e) => onSortChange(e.target.value as SortMode)}
        title="Сортировка"
      >
        <option value="name">По имени</option>
        <option value="added">По дате добавления</option>
        <option value="lastPlayed">По последнему запуску</option>
        <option value="playTime">По времени в игре</option>
        <option value="rating">По оценке</option>
      </select>
      <button type="button" className="btn" onClick={onBigPicture} title="F11">
        ▣ Big Picture
      </button>
      <button type="button" className="btn" onClick={onRandom} title="Ctrl+R">
        🎲 Random
      </button>
      <button type="button" className="btn" onClick={onSettings} title="Настройки">
        ⚙
      </button>
    </header>
  )
}
