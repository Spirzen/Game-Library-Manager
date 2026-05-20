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

function SettingCheck({
  checked,
  onChange,
  label,
  description
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  description: string
}) {
  return (
    <div className="settings-field">
      <label className="settings-check">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="settings-check-label">{label}</span>
      </label>
      <p className="settings-field-hint">{description}</p>
    </div>
  )
}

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
                <SettingCheck
                  checked={settings.preferSteamProtocol}
                  onChange={(v) => setSettings((s) => ({ ...s, preferSteamProtocol: v }))}
                  label="Запускать Steam-игры через steam://"
                  description="Если у игры нет своего exe в профиле запуска, GLM откроет её через протокол Steam. Отключите, если нужен только прямой запуск exe."
                />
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

                <SettingCheck
                  checked={settings.features.discoverSteamOnAllDrives}
                  onChange={(v) => setFeature('discoverSteamOnAllDrives', v)}
                  label="Искать библиотеки на дисках D:–Z:"
                  description="Дополнительно сканирует типичные пути SteamLibrary и Games\\Steam на всех локальных дисках. Путь к steam.exe задаётся полем выше."
                />
                <p className="settings-hint">
                  Ниже — папки <strong>steamapps</strong> на каждом диске; при первом запуске заполняются
                  автоматически, можно править вручную.
                </p>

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
                  Импорт отдельных магазинов — меню «Импорт» на панели. Снятые галочки исключают магазин
                  только из пункта «Все магазины».
                </p>
                <p className="settings-hint">
                  Epic, GOG, Xbox и Ubisoft ищут уже <strong>установленные</strong> игры (папки лаунчера и
                  реестр). После установки нажмите импорт нужного магазина.
                </p>
                {(Object.keys(STORE_INTEGRATION_LABELS) as (keyof StoreIntegrations)[]).map((key) => (
                  <SettingCheck
                    key={key}
                    checked={settings.integrations[key]}
                    onChange={(v) => setIntegration(key, v)}
                    label={STORE_INTEGRATION_LABELS[key]}
                    description={
                      key === 'steam'
                        ? 'Включает Steam в массовый импорт «Все магазины». Отдельный импорт Steam доступен всегда.'
                        : `Включает ${STORE_INTEGRATION_LABELS[key]} в массовый импорт. Отдельный импорт этого магазина доступен всегда.`
                    }
                  />
                ))}
              </>
            )}

            {tab === 'launch' && (
              <>
                <h3 className="settings-section">Запуск игр</h3>
                <p className="settings-hint">
                  Скрипт выполняется перед каждым запуском игры (если не переопределён в профиле игры).
                </p>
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
                <SettingCheck
                  checked={settings.watchEnabled}
                  onChange={(v) => setSettings((s) => ({ ...s, watchEnabled: v }))}
                  label="Следить за изменениями и обновлять библиотеку"
                  description="При появлении или удалении игр в отслеживаемых папках библиотека обновляется автоматически."
                />
                <SettingCheck
                  checked={settings.watchSteamLibraries}
                  onChange={(v) => setSettings((s) => ({ ...s, watchSteamLibraries: v }))}
                  label="Включить папки Steam (все найденные steamapps)"
                  description="Добавляет к слежению все пути steamapps из настроек Steam, не только ручные папки ниже."
                />
                <label>Дополнительные папки для слежения</label>
                <p className="settings-hint">Любые каталоги с играми — GLM будет реагировать на новые exe и папки.</p>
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
                <SettingCheck
                  checked={settings.features.discordRpc}
                  onChange={(v) => {
                    setFeature('discordRpc', v)
                    setSettings((s) => ({ ...s, discordEnabled: v }))
                  }}
                  label="Показывать «играю в…» в Discord"
                  description="Требуется запущенный Discord на этом ПК и Application ID из портала разработчиков."
                />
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
                <SettingCheck
                  checked={settings.features.igdbEnrichment}
                  onChange={(v) => setFeature('igdbEnrichment', v)}
                  label="Разрешить «Подтянуть из IGDB» в карточке игры"
                  description="Нужны Client ID и Secret с dev.twitch.tv. Без ключей кнопка в карточке будет недоступна."
                />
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
                <h3 className="settings-section">Steam — синхронизация</h3>
                <SettingCheck
                  checked={settings.features.fastSteamImport}
                  onChange={(v) => setFeature('fastSteamImport', v)}
                  label="Быстрый импорт Steam"
                  description="Читает только .acf и добавляет steam:// без глубокого поиска exe. Быстрее на больших библиотеках."
                />
                <SettingCheck
                  checked={settings.features.pruneMissingSteamGames}
                  onChange={(v) => setFeature('pruneMissingSteamGames', v)}
                  label="Удалять пропавшие Steam-игры при скане"
                  description="Убирает из GLM записи Steam, которых нет в последнем скане. Включайте только если пути библиотек настроены верно."
                />
                <h3 className="settings-section">Поведение интерфейса</h3>
                <SettingCheck
                  checked={settings.features.dragDropImport}
                  onChange={(v) => setFeature('dragDropImport', v)}
                  label="Drag-and-drop в библиотеку"
                  description="Перетаскивание .exe или папки на окно добавляет игру без диалога."
                />
                <SettingCheck
                  checked={settings.features.confirmDelete}
                  onChange={(v) => setFeature('confirmDelete', v)}
                  label="Подтверждение перед удалением"
                  description="Показывает диалог перед удалением игры из библиотеки (не с диска)."
                />
                <SettingCheck
                  checked={settings.features.showHiddenInLibrary}
                  onChange={(v) => setFeature('showHiddenInLibrary', v)}
                  label="Показывать скрытые игры в списке"
                  description="Скрытые игры остаются в базе, но по умолчанию не видны в сетке — эта опция возвращает их в общий список."
                />
                <h3 className="settings-section">Резервная копия</h3>
                <p className="settings-hint">
                  Экспорт и импорт JSON — меню «Данные» на верхней панели.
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
