import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLibrary } from './hooks/useLibrary'
import { useToast } from './hooks/useToast'
import { useHotkeys } from './hooks/useHotkeys'
import { useDropZone } from './hooks/useDropZone'
import { GameCard } from './components/GameCard'
import { AddGameModal } from './components/AddGameModal'
import { EditGameModal } from './components/EditGameModal'
import { GameDetail } from './components/GameDetail'
import { ContextMenu, type ContextMenuItem } from './components/ContextMenu'
import { LaunchProfilesModal } from './components/LaunchProfilesModal'
import { Sidebar, type View } from './components/Sidebar'
import { Toolbar } from './components/Toolbar'
import { RandomOverlay } from './components/RandomOverlay'
import { SettingsModal } from './components/SettingsModal'
import { StatsPanel } from './components/StatsPanel'
import { Toast } from './components/Toast'
import { HeroBackdrop } from './components/HeroBackdrop'
import { AmbientBackground } from './components/AmbientBackground'
import { DropOverlay } from './components/DropOverlay'
import { BigPicture } from './components/BigPicture'
import type { Game, GameStatus, RandomFilters, SortMode } from '../../shared/types'
import { GAME_STATUS_LABELS } from '../../shared/types'
import { collectAllTags, gameHasTag } from './utils/tags'
import { useAppSettings } from './hooks/useAppSettings'

export default function App() {
  const {
    data,
    loading,
    refresh,
    addGame,
    updateGame,
    removeGame,
    launchGame,
    toggleFavorite,
    addCollection,
    toggleGameCollection,
    getGameById
  } = useLibrary()

  const { toast, showToast } = useToast()
  const { settings: appSettings, reload: reloadAppSettings } = useAppSettings()
  const searchRef = useRef<HTMLInputElement>(null)

  const [view, setView] = useState<View>('all')
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<GameStatus | null>(null)
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortMode>('name')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingGame, setEditingGame] = useState<Game | null>(null)
  const [profilesGame, setProfilesGame] = useState<Game | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [showStats, setShowStats] = useState(false)
  const [showRandom, setShowRandom] = useState(false)
  const [showBigPicture, setShowBigPicture] = useState(false)
  const [randomGame, setRandomGame] = useState<Game | null>(null)
  const [newCollectionName, setNewCollectionName] = useState('')
  const [contextMenu, setContextMenu] = useState<{
    x: number
    y: number
    items: ContextMenuItem[]
  } | null>(null)

  const selectedGame = selectedId ? getGameById(selectedId) : null
  const allTags = useMemo(() => collectAllTags(data.games), [data.games])

  useEffect(() => {
    return window.api.onLibraryUpdated(() => {
      refresh()
      showToast('Библиотека обновлена (watch)')
    })
  }, [refresh, showToast])

  const handleViewChange = (v: View, collectionId?: string | null) => {
    setView(v)
    setActiveCollectionId(collectionId ?? null)
    if (v !== 'random') setShowRandom(false)
  }

  const filteredGames = useMemo(() => {
    let list = data.games.filter(
      (g) => appSettings.features.showHiddenInLibrary || !g.hidden
    )
    if (statusFilter) list = list.filter((g) => g.status === statusFilter)
    if (tagFilter) list = list.filter((g) => gameHasTag(g, tagFilter))
    if (view === 'favorites') list = list.filter((g) => g.favorite)
    if (view === 'collection' && activeCollectionId) {
      list = list.filter((g) => g.collectionIds.includes(activeCollectionId))
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter((g) => g.name.toLowerCase().includes(q))
    }

    const sorted = [...list]
    switch (sort) {
      case 'added':
        sorted.sort((a, b) => b.addedAt - a.addedAt)
        break
      case 'lastPlayed':
        sorted.sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))
        break
      case 'playTime':
        sorted.sort((a, b) => b.playTimeMinutes - a.playTimeMinutes)
        break
      case 'rating':
        sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name, 'ru'))
        break
      default:
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'ru'))
    }
    return sorted
  }, [data.games, view, activeCollectionId, statusFilter, tagFilter, search, sort, appSettings.features.showHiddenInLibrary])

  const bigPictureGames = useMemo(
    () => data.games.filter((g) => !g.hidden),
    [data.games]
  )

  const pickRandom = useCallback(
    async (filters: RandomFilters) => {
      const game = await window.api.pickRandom(filters)
      if (!game) {
        showToast('Нет игр по выбранным фильтрам')
        return null
      }
      setRandomGame(game)
      setShowRandom(true)
      setView('random')
      return game
    },
    [showToast]
  )

  const openRandom = () => {
    setShowRandom(true)
    setView('random')
    setRandomGame(null)
  }

  const closeOverlays = () => {
    if (showRandom) {
      setShowRandom(false)
      setRandomGame(null)
      setView('all')
    }
    if (showBigPicture) setShowBigPicture(false)
    if (showSettings) setShowSettings(false)
    if (showStats) setShowStats(false)
    if (showAddModal) setShowAddModal(false)
    if (editingGame) setEditingGame(null)
    if (profilesGame) setProfilesGame(null)
    if (selectedId) setSelectedId(null)
  }

  const handleDrop = useCallback(
    async (paths: string[]) => {
      if (!appSettings.features.dragDropImport) {
        showToast('Drag-and-drop отключён в настройках')
        return
      }
      const result = await window.api.handleDrop(paths)
      await refresh()
      showToast(`Добавлено: ${result.added} (скан: ${result.scanned}, пропуск: ${result.skipped})`)
    },
    [refresh, showToast, appSettings.features.dragDropImport]
  )

  const { dragOver, dragHandlers } = useDropZone(
    appSettings.features.dragDropImport ? handleDrop : async () => {}
  )

  useHotkeys({
    onSearch: () => searchRef.current?.focus(),
    onRandom: openRandom,
    onBigPicture: () => setShowBigPicture(true),
    onPlaySelected: () => selectedGame && launchGame(selectedGame.id),
    onEscape: closeOverlays
  })

  const handleAddManual = async (name: string, path: string) => {
    const profileId = crypto.randomUUID()
    await addGame({
      name,
      executablePath: path,
      source: 'manual',
      favorite: false,
      hidden: false,
      status: 'backlog',
      collectionIds: [],
      rating: 0,
      tags: [],
      launchProfiles: [{ id: profileId, name: 'По умолчанию' }],
      defaultProfileId: profileId,
      playTimeMinutes: 0,
      playSessions: 0
    })
    showToast(`Добавлено: ${name}`)
  }

  const handleScanFolder = async () => {
    const folder = await window.api.pickFolder()
    if (!folder) return
    const result = await window.api.scanFolder(folder)
    await refresh()
    showToast(`Добавлено ${result.added.length} игр (пропущено: ${result.skipped})`)
  }

  const handleSteamImport = async () => {
    try {
      const result = await window.api.importSteam()
      await refresh()
      const libs = result.libraryPaths.length ? ` · ${result.libraryPaths.length} библ.` : ''
      const scan = result.scannedManifests != null ? ` · манифестов ${result.scannedManifests}` : ''
      const steamOnly =
        result.importedViaSteamProtocol != null && result.importedViaSteamProtocol > 0
          ? ` · steam://${result.importedViaSteamProtocol}`
          : ''
      if (result.added.length === 0 && result.updated === 0 && (result.matchedExisting ?? 0) > 0) {
        showToast(`Steam: все ${result.matchedExisting} игр уже в библиотеке${libs}`)
      } else {
        showToast(
          `Steam: +${result.added.length}, обновлено ${result.updated}, удалено ${result.removed}${libs}${scan}${steamOnly}`
        )
      }
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Ошибка импорта Steam')
    }
  }

  const handleEpicImport = async () => {
    try {
      const result = await window.api.importEpic()
      await refresh()
      showToast(`Epic: +${result.added.length}, пропущено ${result.skipped}`)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Ошибка Epic')
    }
  }

  const handleGogImport = async () => {
    try {
      const result = await window.api.importGog()
      await refresh()
      showToast(`GOG: +${result.added.length}, пропущено ${result.skipped}`)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Ошибка GOG')
    }
  }

  const handleXboxImport = async () => {
    try {
      const result = await window.api.importXbox()
      await refresh()
      showToast(`Xbox: +${result.added.length}, пропущено ${result.skipped}`)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Ошибка Xbox')
    }
  }

  const handleUbisoftImport = async () => {
    try {
      const result = await window.api.importUbisoft()
      await refresh()
      showToast(`Ubisoft: +${result.added.length}, пропущено ${result.skipped}`)
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Ошибка Ubisoft')
    }
  }

  const handleImportAll = async () => {
    try {
      const r = await window.api.importAllStores()
      await refresh()
      const parts = [
        r.steam ? `Steam +${r.steam.added.length}` : r.steamError ?? 'Steam —',
        `Epic +${r.epic.added.length}`,
        `GOG +${r.gog.added.length}`,
        `Xbox +${r.xbox.added.length}`,
        `Ubisoft +${r.ubisoft.added.length}`
      ]
      showToast(parts.join(' · '))
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Ошибка импорта')
    }
  }

  const handleExportBackup = async () => {
    const r = await window.api.exportLibraryBackup()
    if (r.ok && r.path) showToast(`Экспорт: ${r.path}`)
    else if (!r.ok) showToast('Экспорт отменён')
  }

  const handleImportBackup = async () => {
    const replace = window.confirm(
      'Заменить текущую библиотеку целиком?\n\nOK = заменить\nОтмена = объединить с текущей'
    )
    const r = await window.api.importLibraryBackup(replace ? 'replace' : 'merge')
    if (r.ok) {
      await refresh()
      showToast(`Импорт OK, игр: ${r.games}`)
    }
  }

  const handleEnrichIgdb = async (game: Game) => {
    const updated = await window.api.enrichGameIgdb(game.id)
    await refresh()
    if (selectedId === game.id) setSelectedId(updated.id)
    showToast(`IGDB: ${updated.name}`)
  }

  const handleCreateCollection = async () => {
    const name = newCollectionName.trim()
    if (!name) return
    const colors = ['#00ff88', '#00ccff', '#88ff00', '#ff00aa', '#ffaa00']
    const color = colors[data.collections.length % colors.length]
    await addCollection(name, color)
    setNewCollectionName('')
    showToast(`Коллекция «${name}» создана`)
  }

  const handleAddToToday = async (game: Game) => {
    const result = await window.api.addToTodayQueue(game.id)
    await refresh()
    if (result.ok) showToast(`«${game.name}» в очередь на сегодня`)
    else showToast('Очередь полна (макс. 3 игры)')
  }

  const handleTodayRemove = async (gameId: string) => {
    await window.api.removeFromTodayQueue(gameId)
    await refresh()
  }

  const handleTodayAddSlot = () => {
    if (selectedGame) void handleAddToToday(selectedGame)
    else showToast('Выберите игру в списке, затем нажмите + в слоте или «В Сегодня»')
  }

  const handleStatusChange = async (game: Game, status: GameStatus) => {
    await updateGame({ ...game, status })
  }

  const handleRatingChange = async (game: Game, rating: number) => {
    await updateGame({ ...game, rating })
  }

  const handleTagsChange = async (game: Game, tags: string[]) => {
    await updateGame({ ...game, tags })
  }

  const confirmRemoveGame = (game: Game) => {
    if (appSettings.features.confirmDelete && !window.confirm(`Удалить «${game.name}» из библиотеки?`)) return
    void (async () => {
      await removeGame(game.id)
      if (selectedId === game.id) setSelectedId(null)
      showToast('Игра удалена')
    })()
  }

  const openGameContextMenu = (game: Game, e: React.MouseEvent) => {
    const items: ContextMenuItem[] = [
      {
        id: 'play',
        label: 'Играть',
        icon: '▶',
        onClick: () => launchGame(game.id, game.defaultProfileId ?? game.launchProfiles[0]?.id)
      },
      {
        id: 'fav',
        label: game.favorite ? 'Убрать из избранного' : 'В избранное',
        icon: '★',
        onClick: () => toggleFavorite(game)
      },
      { id: 'sep1', label: '', separator: true, onClick: () => {} },
      {
        id: 'edit',
        label: 'Редактировать',
        icon: '✎',
        onClick: () => {
          setSelectedId(game.id)
          setEditingGame(game)
        }
      },
      {
        id: 'profiles',
        label: 'Профили запуска',
        icon: '⚙',
        onClick: () => {
          setSelectedId(game.id)
          setProfilesGame(game)
        }
      },
      {
        id: 'today',
        label: 'В «Сегодня»',
        icon: '+',
        onClick: () => void handleAddToToday(game)
      },
      { id: 'sep2', label: '', separator: true, onClick: () => {} },
      {
        id: 'remove',
        label: 'Удалить',
        icon: '✕',
        danger: true,
        onClick: () => confirmRemoveGame(game)
      }
    ]
    setContextMenu({ x: e.clientX, y: e.clientY, items })
  }

  const openGridContextMenu = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.game-card')) return
    e.preventDefault()
    const items: ContextMenuItem[] = [
      {
        id: 'add',
        label: 'Добавить игру',
        icon: '+',
        onClick: () => setShowAddModal(true)
      },
      {
        id: 'scan',
        label: 'Сканировать папку',
        icon: '📁',
        onClick: () => void handleScanFolder()
      },
      {
        id: 'steam',
        label: 'Импорт Steam',
        onClick: () => void handleSteamImport()
      },
      { id: 'sep', label: '', separator: true, onClick: () => {} },
      {
        id: 'random',
        label: 'Случайная игра',
        icon: '🎲',
        onClick: openRandom
      }
    ]
    setContextMenu({ x: e.clientX, y: e.clientY, items })
  }

  const viewTitle =
    view === 'favorites'
      ? 'Избранное'
      : statusFilter
        ? GAME_STATUS_LABELS[statusFilter]
        : tagFilter
        ? `Тег: ${tagFilter}`
        : view === 'collection' && activeCollectionId
          ? (data.collections.find((c) => c.id === activeCollectionId)?.name ?? 'Коллекция')
          : view === 'random'
            ? 'Случайная игра'
            : 'Все игры'

  if (loading) {
    return (
      <div className="app" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ color: 'var(--neon)', letterSpacing: '0.2em' }}>ЗАГРУЗКА...</span>
      </div>
    )
  }

  return (
    <div className={`app ${dragOver ? 'app-drag-over' : ''}`} {...dragHandlers}>
      <AmbientBackground />
      <HeroBackdrop game={selectedGame} />

      <Sidebar
        data={data}
        view={view}
        activeCollectionId={activeCollectionId}
        statusFilter={statusFilter}
        tagFilter={tagFilter}
        allTags={allTags}
        newCollectionName={newCollectionName}
        onViewChange={handleViewChange}
        onStatusFilterChange={setStatusFilter}
        onTagFilterChange={setTagFilter}
        onNewCollectionNameChange={setNewCollectionName}
        onCreateCollection={handleCreateCollection}
        onRandom={openRandom}
        onBigPicture={() => setShowBigPicture(true)}
        onStats={() => setShowStats(true)}
        onAddGame={() => setShowAddModal(true)}
        onScanFolder={handleScanFolder}
        onSteamImport={handleSteamImport}
        onEpicImport={handleEpicImport}
        onGogImport={handleGogImport}
        onXboxImport={handleXboxImport}
        onUbisoftImport={handleUbisoftImport}
        onImportAll={handleImportAll}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        integrations={appSettings.integrations}
        onSettings={() => setShowSettings(true)}
        onLaunch={(g, pid) => launchGame(g.id, pid)}
        onTodayRemove={handleTodayRemove}
        onTodayAddSlot={handleTodayAddSlot}
      />

      <main className="main">
        <Toolbar
          title={viewTitle}
          search={search}
          searchRef={searchRef}
          sort={sort}
          canRemove={!!selectedGame}
          onSearchChange={setSearch}
          onSortChange={setSort}
          onAddGame={() => setShowAddModal(true)}
          onRemoveSelected={() => selectedGame && confirmRemoveGame(selectedGame)}
          onRandom={openRandom}
          onBigPicture={() => setShowBigPicture(true)}
          onSettings={() => setShowSettings(true)}
        />

        <div className="content" onContextMenu={openGridContextMenu}>
          {filteredGames.length === 0 ? (
            <div className="empty-state">
              <h2>Пусто</h2>
              <p>Перетащите .exe или папку · ПКМ по сетке · + Добавить</p>
            </div>
          ) : (
            <div className="game-grid">
              {filteredGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  onSelect={(g) => setSelectedId(g.id)}
                  onLaunch={(g) =>
                    launchGame(g.id, g.defaultProfileId ?? g.launchProfiles[0]?.id)
                  }
                  onToggleFavorite={toggleFavorite}
                  onRemove={confirmRemoveGame}
                  onContextMenu={openGameContextMenu}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {selectedGame && !showBigPicture && (
        <GameDetail
          game={selectedGame}
          collections={data.collections}
          allTags={allTags}
          onClose={() => setSelectedId(null)}
          onLaunch={(pid) => launchGame(selectedGame.id, pid)}
          onEdit={() => setEditingGame(selectedGame)}
          onProfiles={() => setProfilesGame(selectedGame)}
          onRemove={() => confirmRemoveGame(selectedGame)}
          onToggleFavorite={() => toggleFavorite(selectedGame)}
          onToggleCollection={(cid) => toggleGameCollection(selectedGame, cid)}
          onStatusChange={(s) => handleStatusChange(selectedGame, s)}
          onRatingChange={(r) => handleRatingChange(selectedGame, r)}
          onTagsChange={(t) => handleTagsChange(selectedGame, t)}
          onAddToToday={() => handleAddToToday(selectedGame)}
          igdbEnabled={appSettings.features.igdbEnrichment}
          onEnrichIgdb={() => handleEnrichIgdb(selectedGame)}
        />
      )}

      {showAddModal && (
        <AddGameModal
          onClose={() => setShowAddModal(false)}
          onAddManual={handleAddManual}
          onPickExe={() => window.api.pickExecutable()}
        />
      )}

      {editingGame && (
        <EditGameModal
          game={editingGame}
          allTags={allTags}
          onClose={() => setEditingGame(null)}
          onSave={async (g) => {
            await updateGame(g)
            showToast('Сохранено')
          }}
          onPickExe={() => window.api.pickExecutable()}
          onPickCover={() => window.api.pickCoverImage()}
        />
      )}

      {profilesGame && (
        <LaunchProfilesModal
          game={profilesGame}
          onClose={() => setProfilesGame(null)}
          onSave={async (g) => {
            await updateGame(g)
            showToast('Профили сохранены')
          }}
          onPickExe={() => window.api.pickExecutable()}
          onPickScript={() => window.api.pickScript()}
        />
      )}

      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onSaved={() => {
            void reloadAppSettings()
            showToast('Настройки сохранены')
          }}
        />
      )}

      {showStats && <StatsPanel onClose={() => setShowStats(false)} />}

      {showRandom && (
        <RandomOverlay
          games={data.games}
          result={randomGame}
          collections={data.collections}
          onSpin={pickRandom}
          onLaunch={() =>
            randomGame &&
            launchGame(randomGame.id, randomGame.defaultProfileId ?? randomGame.launchProfiles[0]?.id)
          }
          onClose={() => {
            setShowRandom(false)
            setRandomGame(null)
            setView('all')
          }}
        />
      )}

      {showBigPicture && (
        <BigPicture
          games={bigPictureGames}
          onClose={() => setShowBigPicture(false)}
          onSelect={(g) => setSelectedId(g.id)}
          onLaunch={(g) => launchGame(g.id, g.defaultProfileId ?? g.launchProfiles[0]?.id)}
        />
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenu.items}
          onClose={() => setContextMenu(null)}
        />
      )}

      <DropOverlay active={dragOver} />
      <Toast message={toast} />
    </div>
  )
}
