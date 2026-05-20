import { useState } from 'react'

interface Props {
  onClose: () => void
  onAddManual: (name: string, path: string) => Promise<void>
  onPickExe: () => Promise<string | null>
}

export function AddGameModal({ onClose, onAddManual, onPickExe }: Props) {
  const [name, setName] = useState('')
  const [path, setPath] = useState('')
  const [saving, setSaving] = useState(false)

  const pickExe = async () => {
    const p = await onPickExe()
    if (p) {
      setPath(p)
      if (!name) {
        const base = p.split(/[/\\]/).pop()?.replace(/\.exe$/i, '') ?? ''
        setName(base)
      }
    }
  }

  const submit = async () => {
    if (!name.trim() || !path.trim()) return
    setSaving(true)
    try {
      await onAddManual(name.trim(), path.trim())
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Добавить игру</h2>
        <label>Название</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Cyberpunk 2077" />
        <label>Исполняемый файл (.exe)</label>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <input
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="C:\Games\..."
            style={{ marginBottom: 0, flex: 1 }}
          />
          <button type="button" className="btn" onClick={pickExe}>
            Обзор
          </button>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Отмена
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving || !name || !path}
            onClick={submit}
          >
            {saving ? '...' : 'Добавить'}
          </button>
        </div>
      </div>
    </div>
  )
}
