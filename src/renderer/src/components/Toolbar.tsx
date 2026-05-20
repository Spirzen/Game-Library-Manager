import { useState, type RefObject } from 'react'
import type { Collection } from '../../../shared/types'
import { STORE_INTEGRATION_LABELS } from '../../../shared/types'
import type { SortMode } from '../../../shared/types'
import { DropdownMenu, type DropdownItem } from './DropdownMenu'

interface Props {
  title: string
  search: string
  searchRef?: RefObject<HTMLInputElement | null>
  sort: SortMode
  canRemove?: boolean
  collections: Collection[]
  collectionFilter: string | null
  newCollectionName: string
  onSearchChange: (q: string) => void
  onSortChange: (sort: SortMode) => void
  onAddGame: () => void
  onScanFolder: () => void
  onRemoveSelected?: () => void
  onRandom: () => void
  onBigPicture: () => void
  onSettings: () => void
  onSteamImport: () => void
  onEpicImport: () => void
  onGogImport: () => void
  onXboxImport: () => void
  onUbisoftImport: () => void
  onImportAll: () => void
  onExportBackup: () => void
  onImportBackup: () => void
  onCollectionFilterChange: (id: string | null) => void
  onNewCollectionNameChange: (name: string) => void
  onCreateCollection: () => void
}

type MenuKey = 'add' | 'import' | 'collections' | 'data' | null

export function Toolbar({
  title,
  search,
  searchRef,
  sort,
  canRemove,
  collections,
  collectionFilter,
  newCollectionName,
  onSearchChange,
  onSortChange,
  onAddGame,
  onScanFolder,
  onRemoveSelected,
  onRandom,
  onBigPicture,
  onSettings,
  onSteamImport,
  onEpicImport,
  onGogImport,
  onXboxImport,
  onUbisoftImport,
  onImportAll,
  onExportBackup,
  onImportBackup,
  onCollectionFilterChange,
  onNewCollectionNameChange,
  onCreateCollection
}: Props) {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null)
  const setMenu = (key: MenuKey) => (open: boolean) => setOpenMenu(open ? key : null)

  const addItems: DropdownItem[] = [
    { id: 'game', label: 'Добавить игру вручную', onClick: onAddGame },
    { id: 'folder', label: 'Сканировать папку', onClick: onScanFolder }
  ]

  const importItems: DropdownItem[] = [
    { id: 'all', label: 'Все магазины', onClick: onImportAll, accent: true },
    { id: 'steam', label: STORE_INTEGRATION_LABELS.steam, onClick: onSteamImport, dividerBefore: true },
    { id: 'epic', label: STORE_INTEGRATION_LABELS.epic, onClick: onEpicImport },
    { id: 'gog', label: STORE_INTEGRATION_LABELS.gog, onClick: onGogImport },
    { id: 'xbox', label: STORE_INTEGRATION_LABELS.xbox, onClick: onXboxImport },
    { id: 'ubisoft', label: STORE_INTEGRATION_LABELS.ubisoft, onClick: onUbisoftImport }
  ]

  const collectionItems: DropdownItem[] = [
    {
      id: 'none',
      label: 'Все коллекции',
      onClick: () => onCollectionFilterChange(null),
      accent: !collectionFilter
    },
    ...collections.map((c) => ({
      id: c.id,
      label: c.name,
      onClick: () => onCollectionFilterChange(collectionFilter === c.id ? null : c.id),
      accent: collectionFilter === c.id
    }))
  ]

  const dataItems: DropdownItem[] = [
    { id: 'export', label: 'Экспорт JSON', onClick: onExportBackup },
    { id: 'import', label: 'Импорт JSON', onClick: onImportBackup }
  ]

  return (
    <header className="toolbar">
      <h1 className="toolbar-title">{title}</h1>

      <div className="toolbar-cluster toolbar-cluster-primary">
        <DropdownMenu
          label="Добавить"
          variant="primary"
          items={addItems}
          open={openMenu === 'add'}
          onOpenChange={setMenu('add')}
        />
        <DropdownMenu
          label="Импорт"
          items={importItems}
          open={openMenu === 'import'}
          onOpenChange={setMenu('import')}
          title="Установленные игры с лаунчеров"
        />
        <DropdownMenu
          label="Коллекции"
          items={collectionItems}
          open={openMenu === 'collections'}
          onOpenChange={setMenu('collections')}
        >
          <div className="dropdown-inline" onClick={(e) => e.stopPropagation()}>
            <input
              className="search dropdown-inline-input"
              placeholder="Новая коллекция"
              value={newCollectionName}
              onChange={(e) => onNewCollectionNameChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onCreateCollection()}
            />
            <button type="button" className="btn btn-sm" onClick={onCreateCollection}>
              +
            </button>
          </div>
        </DropdownMenu>
        <DropdownMenu
          label="Данные"
          items={dataItems}
          open={openMenu === 'data'}
          onOpenChange={setMenu('data')}
          title="Резервная копия библиотеки"
        />
        <button
          type="button"
          className="btn btn-danger btn-compact"
          onClick={onRemoveSelected}
          disabled={!canRemove}
          title="Удалить выбранную игру"
        >
          Удалить
        </button>
      </div>

      <div className="toolbar-cluster toolbar-cluster-search">
        <input
          ref={searchRef}
          className="search toolbar-search"
          placeholder="Поиск (Ctrl+F)"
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
          <option value="added">По дате</option>
          <option value="lastPlayed">Последний запуск</option>
          <option value="playTime">Время в игре</option>
          <option value="rating">По оценке</option>
        </select>
      </div>

      <div className="toolbar-cluster toolbar-cluster-tools">
        <button type="button" className="btn btn-compact" onClick={onRandom} title="Ctrl+R">
          Случайная
        </button>
        <button type="button" className="btn btn-compact" onClick={onBigPicture} title="F11">
          Big Picture
        </button>
        <button type="button" className="btn btn-icon btn-compact" onClick={onSettings} title="Настройки">
          ⚙
        </button>
      </div>
    </header>
  )
}
