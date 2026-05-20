import type { GameStatus } from '../../../shared/types'
import { GAME_STATUS_LABELS } from '../../../shared/types'
import type { LibrarySourceFilter } from '../utils/filters'

const SOURCE_OPTIONS: { value: LibrarySourceFilter; label: string }[] = [
  { value: '', label: 'Все источники' },
  { value: 'steam', label: 'Steam' },
  { value: 'epic', label: 'Epic' },
  { value: 'gog', label: 'GOG' },
  { value: 'xbox', label: 'Xbox' },
  { value: 'ubisoft', label: 'Ubisoft' },
  { value: 'own', label: 'Своя' }
]

interface Props {
  allTags: string[]
  sourceFilter: LibrarySourceFilter | null
  statusFilter: GameStatus | null
  collectionFilter: string | null
  tagFilter: string | null
  onSourceChange: (v: LibrarySourceFilter | null) => void
  onStatusChange: (v: GameStatus | null) => void
  onTagChange: (tag: string | null) => void
  onClear: () => void
}

export function LibraryFilters({
  allTags,
  sourceFilter,
  statusFilter,
  collectionFilter,
  tagFilter,
  onSourceChange,
  onStatusChange,
  onTagChange,
  onClear
}: Props) {
  const hasActive = !!(sourceFilter || statusFilter || collectionFilter || tagFilter)

  return (
    <div className="library-filters">
      <select
        className="filter-select"
        value={sourceFilter ?? ''}
        onChange={(e) => onSourceChange((e.target.value || null) as LibrarySourceFilter | null)}
        title="Источник / магазин"
      >
        {SOURCE_OPTIONS.map((o) => (
          <option key={o.value || 'all'} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      <select
        className="filter-select"
        value={statusFilter ?? ''}
        onChange={(e) => onStatusChange((e.target.value || null) as GameStatus | null)}
        title="Статус"
      >
        <option value="">Все статусы</option>
        {(Object.keys(GAME_STATUS_LABELS) as GameStatus[]).map((s) => (
          <option key={s} value={s}>
            {GAME_STATUS_LABELS[s]}
          </option>
        ))}
      </select>

      <select
        className="filter-select"
        value={tagFilter ?? ''}
        onChange={(e) => onTagChange(e.target.value || null)}
        title="Тег"
        disabled={allTags.length === 0}
      >
        <option value="">Все теги</option>
        {allTags.map((tag) => (
          <option key={tag} value={tag}>
            #{tag}
          </option>
        ))}
      </select>

      {hasActive && (
        <button type="button" className="btn btn-sm" onClick={onClear}>
          Сбросить
        </button>
      )}
    </div>
  )
}
