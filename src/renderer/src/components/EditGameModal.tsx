import { useState } from 'react'
import type { Game, GameStatus } from '../../../shared/types'
import { GAME_STATUS_LABELS } from '../../../shared/types'
import { StarRating } from './StarRating'
import { TagEditor } from './TagEditor'

interface Props {
  game: Game
  allTags: string[]
  onClose: () => void
  onSave: (game: Game) => Promise<void>
  onPickExe: () => Promise<string | null>
  onPickCover: () => Promise<string | null>
}

export function EditGameModal({ game, allTags, onClose, onSave, onPickExe, onPickCover }: Props) {
  const [name, setName] = useState(game.name)
  const [path, setPath] = useState(game.executablePath)
  const [notes, setNotes] = useState(game.notes ?? '')
  const [hidden, setHidden] = useState(game.hidden)
  const [status, setStatus] = useState<GameStatus>(game.status)
  const [rating, setRating] = useState(game.rating ?? 0)
  const [tags, setTags] = useState(game.tags ?? [])
  const [coverPath, setCoverPath] = useState(game.coverPath ?? '')
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    setSaving(true)
    try {
      await onSave({
        ...game,
        name: name.trim(),
        executablePath: path.trim(),
        notes: notes.trim() || undefined,
        hidden,
        status,
        rating,
        tags,
        coverPath: coverPath.trim() || undefined
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <h2>Редактировать</h2>
        <label>Название</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />
        <label>Исполняемый файл</label>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <input
            value={path}
            onChange={(e) => setPath(e.target.value)}
            style={{ marginBottom: 0, flex: 1 }}
          />
          <button
            type="button"
            className="btn"
            onClick={async () => {
              const p = await onPickExe()
              if (p) setPath(p)
            }}
          >
            Обзор
          </button>
        </div>
        <label>Обложка (путь к файлу)</label>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <input
            value={coverPath}
            onChange={(e) => setCoverPath(e.target.value)}
            placeholder="cover.jpg в папке игры или свой путь"
            style={{ marginBottom: 0, flex: 1 }}
          />
          <button
            type="button"
            className="btn"
            onClick={async () => {
              const p = await onPickCover()
              if (p) setCoverPath(p)
            }}
          >
            Обложка
          </button>
        </div>
        <label>Оценка</label>
        <StarRating value={rating} onChange={setRating} />
        <label>Теги</label>
        <TagEditor tags={tags} suggestions={allTags} onChange={setTags} />
        <label>Статус</label>
        <select
          className="sort-select"
          style={{ marginBottom: 14, width: '100%' }}
          value={status}
          onChange={(e) => setStatus(e.target.value as GameStatus)}
        >
          {(Object.keys(GAME_STATUS_LABELS) as GameStatus[]).map((s) => (
            <option key={s} value={s}>
              {GAME_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <label>Заметки</label>
        <textarea
          className="modal-textarea"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
        />
        <label className="filter-check" style={{ marginBottom: 14 }}>
          <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
          Скрыть из библиотеки и рандома
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Отмена
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving || !name.trim() || !path.trim()}
            onClick={submit}
          >
            {saving ? '...' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  )
}
