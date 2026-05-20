import { useState } from 'react'
import type { Game, LaunchProfile } from '../../../shared/types'

const newId = () => crypto.randomUUID()

interface Props {
  game: Game
  onClose: () => void
  onSave: (game: Game) => Promise<void>
  onPickExe: () => Promise<string | null>
  onPickScript: () => Promise<string | null>
}

const emptyProfile = (): LaunchProfile => ({
  id: newId(),
  name: 'Новый профиль',
  args: '',
  runAsAdmin: false
})

export function LaunchProfilesModal({
  game,
  onClose,
  onSave,
  onPickExe,
  onPickScript
}: Props) {
  const [profiles, setProfiles] = useState<LaunchProfile[]>(
    game.launchProfiles?.length ? [...game.launchProfiles] : [emptyProfile()]
  )
  const [defaultId, setDefaultId] = useState(game.defaultProfileId ?? profiles[0]?.id)
  const [activeIdx, setActiveIdx] = useState(0)
  const [saving, setSaving] = useState(false)

  const active = profiles[activeIdx] ?? profiles[0]

  const updateActive = (patch: Partial<LaunchProfile>) => {
    setProfiles((list) =>
      list.map((p, i) => (i === activeIdx ? { ...p, ...patch } : p))
    )
  }

  const addProfile = () => {
    const p = emptyProfile()
    setProfiles((list) => [...list, p])
    setActiveIdx(profiles.length)
  }

  const removeProfile = (idx: number) => {
    if (profiles.length <= 1) return
    const removed = profiles[idx]
    const next = profiles.filter((_, i) => i !== idx)
    setProfiles(next)
    if (defaultId === removed.id) setDefaultId(next[0].id)
    setActiveIdx(Math.max(0, idx - 1))
  }

  const submit = async () => {
    setSaving(true)
    try {
      await onSave({
        ...game,
        launchProfiles: profiles,
        defaultProfileId: defaultId
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  if (!active) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide modal-tall" onClick={(e) => e.stopPropagation()}>
        <h2>Профили запуска — {game.name}</h2>

        <div className="profile-tabs">
          {profiles.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className={`profile-tab ${i === activeIdx ? 'active' : ''}`}
              onClick={() => setActiveIdx(i)}
            >
              {p.name}
              {defaultId === p.id && <span className="profile-default-dot">●</span>}
            </button>
          ))}
          <button type="button" className="btn btn-icon" onClick={addProfile}>
            +
          </button>
        </div>

        <label>Название профиля</label>
        <input value={active.name} onChange={(e) => updateActive({ name: e.target.value })} />

        <label>Exe (пусто = основной)</label>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <input
            value={active.executablePath ?? ''}
            onChange={(e) => updateActive({ executablePath: e.target.value || undefined })}
            placeholder={game.executablePath}
            style={{ marginBottom: 0, flex: 1 }}
          />
          <button
            type="button"
            className="btn"
            onClick={async () => {
              const p = await onPickExe()
              if (p) updateActive({ executablePath: p })
            }}
          >
            Обзор
          </button>
        </div>

        <label>Аргументы командной строки</label>
        <input
          value={active.args ?? ''}
          onChange={(e) => updateActive({ args: e.target.value })}
          placeholder='-fullscreen -novid'
        />

        <label>Рабочая папка (cwd)</label>
        <input
          value={active.cwd ?? ''}
          onChange={(e) => updateActive({ cwd: e.target.value || undefined })}
          placeholder={game.installDir ?? ''}
        />

        <label>Пре-лаунч скрипт (.bat / .ps1)</label>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <input
            value={active.preLaunchScript ?? ''}
            onChange={(e) => updateActive({ preLaunchScript: e.target.value || undefined })}
            style={{ marginBottom: 0, flex: 1 }}
          />
          <button
            type="button"
            className="btn"
            onClick={async () => {
              const p = await onPickScript()
              if (p) updateActive({ preLaunchScript: p })
            }}
          >
            Обзор
          </button>
        </div>

        {game.steamAppId && (
          <label className="filter-check" style={{ marginBottom: 10 }}>
            <input
              type="checkbox"
              checked={active.useSteamLaunch === true}
              onChange={(e) => updateActive({ useSteamLaunch: e.target.checked ? true : undefined })}
            />
            Запуск через Steam (steam://)
          </label>
        )}

        <label className="filter-check" style={{ marginBottom: 10 }}>
          <input
            type="checkbox"
            checked={!!active.runAsAdmin}
            onChange={(e) => updateActive({ runAsAdmin: e.target.checked })}
          />
          Запуск от имени администратора (Windows)
        </label>

        <label className="filter-check" style={{ marginBottom: 14 }}>
          <input
            type="radio"
            name="defaultProfile"
            checked={defaultId === active.id}
            onChange={() => setDefaultId(active.id)}
          />
          Профиль по умолчанию
        </label>

        <div className="modal-actions">
          {profiles.length > 1 && (
            <button type="button" className="btn btn-danger" onClick={() => removeProfile(activeIdx)}>
              Удалить профиль
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Отмена
          </button>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={submit}>
            {saving ? '...' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  )
}
