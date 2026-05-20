import { useEffect, useState } from 'react'
import type { AppFeatures, AppSettings, SteamLibrariesInfo, StoreIntegrations } from '../../../shared/types'
import {
  DEFAULT_FEATURES,
  DEFAULT_INTEGRATIONS,
  STORE_INTEGRATION_LABELS
} from '../../../shared/types'

interface Props {
  onClose: () => void
  onSaved: () => void
}

type SettingsTab = 'general' | 'steam' | 'stores' | 'launch' | 'watch' | 'discord' | 'meta' | 'features'

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'general', label: 'Общее' },
  { id: 'steam', label: 'Steam' },
  { id: 'stores', label: 'Магазины' },
  { id: 'launch', label: 'Запуск' },
  { id: 'watch', label: 'Слежение' },
  { id: 'discord', label: 'Discord' },
  { id: 'meta', label: 'Метаданные' },
  { id: 'features', label: 'Функции' }
]

export function SettingsModal({ onClose, onSaved }: Props) {
  const [tab, setTab] = useState<SettingsTab>('general')
  const [settings, setSettings] = useState<AppSettings>({
    preferSteamProtocol: true,
    discordEnabled: false,
    watchEnabled: true,
    watchSteamLibraries: true,
    steamLibraryPaths: [],
    integrations: { ...DEFAULT_INTEGRATIONS },
    features: { ...DEFAULT_FEATURES }
  })
  const [watchPaths, setWatchPaths] = useState<string[]>([])
  const [globalScript, setGlobalScript] = useState('')
  const [steamLibs, setSteamLibs] = useState<SteamLibrariesInfo | null>(null)
  const [newSteamLib, setNewSteamLib] = useState('')
  const [probing, setProbing] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([window.api.getSettings(), window.api.getLibrary()]).then(([s, lib]) => {
      setSettings(s)
      setWatchPaths(lib.watchPaths ?? [])
      setGlobalScript(s.globalPreLaunchScript ?? '')
    })
    void window.api.listSteamLibraries().then(setSteamLibs)
  }, [])

  const refreshSteamLibs = async () => {
    setProbing(true)
    try {
      const info = await window.api.probeSteamLibraries(
        settings.steamPath,
        settings.features.discoverSteamOnAllDrives,
        settings.steamLibraryPaths ?? []
      )
      setSteamLibs(info)
    } finally {
      setProbing(false)
    }
  }

  const detectSteam = async () => {
    const p = await window.api.detectSteamPath()
    if (p) {
      setSettings((s) => ({ ...s, steamPath: p }))
      const info = await window.api.probeSteamLibraries(
        p,
        settings.features.discoverSteamOnAllDrives,
        settings.steamLibraryPaths ?? []
      )
      setSteamLibs(info)
    }
  }

  const addManualSteamLib = async () => {
    const picked = await window.api.pickFolder()
    const raw = (picked ?? newSteamLib).trim()
    if (!raw) return
    setSettings((s) => {
      const paths = [...(s.steamLibraryPaths ?? [])]
      if (!paths.some((p) => p.toLowerCase() === raw.toLowerCase())) paths.push(raw)
      return { ...s, steamLibraryPaths: paths }
    })
    setNewSteamLib('')
  }

  const removeManualSteamLib = (path: string) => {
    setSettings((s) => ({
      ...s,
      steamLibraryPaths: (s.steamLibraryPaths ?? []).filter((p) => p !== path)
    }))
  }

  const setIntegration = (key: keyof StoreIntegrations, value: boolean) => {
    setSettings((s) => ({
      ...s,
      integrations: { ...s.integrations, [key]: value }
    }))
  }

  const setFeature = (key: keyof AppFeatures, value: boolean) => {
    setSettings((s) => ({
      ...s,
      features: { ...s.features, [key]: value }
    }))
  }

  const addWatchPath = async () => {
    const p = await window.api.pickFolder()
    if (p && !watchPaths.includes(p)) setWatchPaths((w) => [...w, p])
  }

  const save = async () => {
    setSaving(true)
    try {
      const toSave: AppSettings = {
        ...settings,
        discordEnabled: settings.features.discordRpc || settings.discordEnabled,
        globalPreLaunchScript: globalScript.trim() || undefined
      }
      await window.api.saveSettings(toSave)
      const lib = await window.api.getLibrary()
      await window.api.saveLibrary({ ...lib, watchPaths })
      onSaved()
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-settings" onClick={(e) => e.stopPropagation()}>
        <div className="settings-layout">
          <aside className="settings-nav">
            <h2>Настройки</h2>
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`settings-nav-btn ${tab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </aside>

          <div className="settings-panel">
            {tab === 'general' && (
              <>
                <h3 className="settings-section">Общее</h3>
                <p className="settings-hint">
                  Здесь собраны основные параметры лаунчера. Импорт магазинов и пути Steam настраиваются
                  в соседних вкладках.
                </p>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={settings.preferSteamProtocol}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, preferSteamProtocol: e.target.checked }))
                    }
                  />
                  Запускать Steam-игры через <code>steam://</code> (если нет отдельного exe в профиле)
                </label>
              </>
            )}

            {tab === 'steam' && (
              <>
                <h3 className="settings-section">Клиент Steam</h3>
                <label>Папка установки Steam (steam.exe)</label>
                <div className="settings-row">
                  <input
                    value={settings.steamPath ?? ''}
                    onChange={(e) => setSettings((s) => ({ ...s, steamPath: e.target.value }))}
                    placeholder="C:\Program Files (x86)\Steam"
                  />
                  <button type="button" className="btn" onClick={detectSteam}>
                    Найти
                  </button>
                </div>

                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={settings.features.discoverSteamOnAllDrives}
                    onChange={(e) => setFeature('discoverSteamOnAllDrives', e.target.checked)}
                  />
                  Искать библиотеки на дисках D:–Z: (SteamLibrary, Games\Steam…)
                </label>

                <div className="settings-row" style={{ marginTop: 12 }}>
                  <button type="button" className="btn" disabled={probing} onClick={refreshSteamLibs}>
                    {probing ? 'Сканирование...' : '↻ Обновить список библиотек'}
                  </button>
                </div>

                {steamLibs && (
                  <div className="steam-lib-summary">
                    <p>
                      Найдено папок <strong>steamapps</strong>: {steamLibs.allPaths.length}
                      {steamLibs.steamPath && (
                        <>
                          {' '}
                          · Steam: <span className="mono">{steamLibs.steamPath}</span>
                        </>
                      )}
                    </p>
                    {steamLibs.autoPaths.length > 0 && (
                      <>
                        <h4 className="settings-sub">Авто (VDF + диски)</h4>
                        <ul className="path-list">
                          {steamLibs.autoPaths.map((p) => (
                            <li key={p}>
                              <span title={p}>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                )}

                <h3 className="settings-section">Ручные папки библиотек</h3>
                <p className="settings-hint">
                  Укажите папки <strong>steamapps</strong> или родительскую <strong>SteamLibrary</strong>{' '}
                  — например <code>D:\SteamLibrary\steamapps</code>. Используются при импорте вместе с
                  авто-списком.
                </p>
                <ul className="path-list">
                  {(settings.steamLibraryPaths ?? []).map((p) => (
                    <li key={p}>
                      <span title={p}>{p}</span>
                      <button type="button" className="btn btn-icon" onClick={() => removeManualSteamLib(p)}>
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="settings-row">
                  <input
                    value={newSteamLib}
                    onChange={(e) => setNewSteamLib(e.target.value)}
                    placeholder="D:\SteamLibrary\steamapps"
                  />
                  <button type="button" className="btn" onClick={addManualSteamLib}>
                    + Папка
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={async () => {
                      const p = await window.api.pickFolder()
                      if (p) {
                        setSettings((s) => {
                          const paths = [...(s.steamLibraryPaths ?? [])]
                          if (!paths.includes(p)) paths.push(p)
                          return { ...s, steamLibraryPaths: paths }
                        })
                      }
                    }}
                  >
                    Обзор
                  </button>
                </div>
              </>
            )}

            {tab === 'stores' && (
              <>
                <h3 className="settings-section">Интеграции с магазинами</h3>
                <p className="settings-hint">
                  Отключённые магазины не сканируются при «↻ Все магазины» и скрывают кнопку импорта в
                  сайдбаре. Ручной импорт одного магазина тоже учитывает флажок.
                </p>
                {(Object.keys(STORE_INTEGRATION_LABELS) as (keyof StoreIntegrations)[]).map((key) => (
                  <label key={key} className="filter-check settings-integration-row">
                    <input
                      type="checkbox"
                      checked={settings.integrations[key]}
                      onChange={(e) => setIntegration(key, e.target.checked)}
                    />
                    <span>{STORE_INTEGRATION_LABELS[key]}</span>
                  </label>
                ))}
              </>
            )}

            {tab === 'launch' && (
              <>
                <h3 className="settings-section">Запуск игр</h3>
                <label>Глобальный пре-лаунч скрипт</label>
                <div className="settings-row">
                  <input
                    value={globalScript}
                    onChange={(e) => setGlobalScript(e.target.value)}
                    placeholder=".bat или .ps1 перед каждым запуском"
                  />
                  <button
                    type="button"
                    className="btn"
                    onClick={async () => {
                      const p = await window.api.pickScript()
                      if (p) setGlobalScript(p)
                    }}
                  >
                    Обзор
                  </button>
                </div>
              </>
            )}

            {tab === 'watch' && (
              <>
                <h3 className="settings-section">Авто-синхронизация</h3>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={settings.watchEnabled}
                    onChange={(e) => setSettings((s) => ({ ...s, watchEnabled: e.target.checked }))}
                  />
                  Следить за изменениями и обновлять библиотеку
                </label>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={settings.watchSteamLibraries}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, watchSteamLibraries: e.target.checked }))
                    }
                  />
                  Включить папки Steam (все найденные steamapps)
                </label>
                <label>Дополнительные папки для слежения</label>
                <ul className="path-list">
                  {watchPaths.map((p) => (
                    <li key={p}>
                      <span title={p}>{p}</span>
                      <button
                        type="button"
                        className="btn btn-icon"
                        onClick={() => setWatchPaths((w) => w.filter((x) => x !== p))}
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
                <button type="button" className="btn" onClick={addWatchPath}>
                  + Добавить папку
                </button>
              </>
            )}

            {tab === 'discord' && (
              <>
                <h3 className="settings-section">Discord Rich Presence</h3>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={settings.features.discordRpc}
                    onChange={(e) => {
                      setFeature('discordRpc', e.target.checked)
                      setSettings((s) => ({ ...s, discordEnabled: e.target.checked }))
                    }}
                  />
                  Показывать «играю в…» в Discord
                </label>
                <label>Application ID</label>
                <input
                  value={settings.discordClientId ?? ''}
                  onChange={(e) => setSettings((s) => ({ ...s, discordClientId: e.target.value }))}
                  placeholder="discord.com/developers"
                />
                <p className="settings-hint">Discord должен быть запущен на этом ПК.</p>
              </>
            )}

            {tab === 'meta' && (
              <>
                <h3 className="settings-section">Обложки — SteamGridDB</h3>
                <label>API Key</label>
                <input
                  value={settings.steamGridDbApiKey ?? ''}
                  onChange={(e) => setSettings((s) => ({ ...s, steamGridDbApiKey: e.target.value }))}
                  type="password"
                  placeholder="Необязательно"
                />
                <h3 className="settings-section">IGDB (Twitch)</h3>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={settings.features.igdbEnrichment}
                    onChange={(e) => setFeature('igdbEnrichment', e.target.checked)}
                  />
                  Разрешить «Подтянуть из IGDB» в карточке игры
                </label>
                <label>Client ID</label>
                <input
                  value={settings.igdbClientId ?? ''}
                  onChange={(e) => setSettings((s) => ({ ...s, igdbClientId: e.target.value }))}
                />
                <label>Client Secret</label>
                <input
                  value={settings.igdbClientSecret ?? ''}
                  onChange={(e) => setSettings((s) => ({ ...s, igdbClientSecret: e.target.value }))}
                  type="password"
                />
                <p className="settings-hint">
                  <a href="https://dev.twitch.tv/console/apps" target="_blank" rel="noreferrer">
                    dev.twitch.tv
                  </a>
                </p>
              </>
            )}

            {tab === 'features' && (
              <>
                <h3 className="settings-section">Поведение интерфейса</h3>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={settings.features.dragDropImport}
                    onChange={(e) => setFeature('dragDropImport', e.target.checked)}
                  />
                  Drag-and-drop: добавление .exe и папок в библиотеку
                </label>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={settings.features.confirmDelete}
                    onChange={(e) => setFeature('confirmDelete', e.target.checked)}
                  />
                  Подтверждение перед удалением игры
                </label>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={settings.features.showHiddenInLibrary}
                    onChange={(e) => setFeature('showHiddenInLibrary', e.target.checked)}
                  />
                  Показывать скрытые игры в общем списке
                </label>
                <h3 className="settings-section">Резервная копия</h3>
                <p className="settings-hint">
                  Экспорт / импорт JSON — кнопки в сайдбаре («↑ Экспорт», «↓ Импорт»).
                </p>
              </>
            )}
          </div>
        </div>

        <div className="modal-actions settings-footer">
          <button type="button" className="btn" onClick={onClose}>
            Отмена
          </button>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={save}>
            {saving ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  )
}
