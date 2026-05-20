import { useState } from 'react'

interface Props {
  tags: string[]
  suggestions?: string[]
  onChange: (tags: string[]) => void
  compact?: boolean
}

function norm(t: string): string {
  return t.trim().toLowerCase()
}

export function TagEditor({ tags, suggestions = [], onChange, compact }: Props) {
  const [input, setInput] = useState('')

  const addTag = (raw: string) => {
    const tag = raw.trim()
    if (!tag) return
    if (tags.some((t) => norm(t) === norm(tag))) return
    onChange([...tags, tag])
    setInput('')
  }

  const removeTag = (tag: string) => {
    onChange(tags.filter((t) => t !== tag))
  }

  const avail = suggestions.filter((s) => !tags.some((t) => norm(t) === norm(s))).slice(0, 8)

  return (
    <div className={`tag-editor ${compact ? 'tag-editor-compact' : ''}`}>
      <div className="tag-chips-row">
        {tags.map((tag) => (
          <span key={tag} className="game-tag">
            {tag}
            <button type="button" className="game-tag-remove" onClick={() => removeTag(tag)}>
              ✕
            </button>
          </span>
        ))}
        {tags.length === 0 && !compact && (
          <span className="tag-hint">Нет тегов — добавьте ниже</span>
        )}
      </div>
      <div className="tag-input-row">
        <input
          className="tag-input"
          placeholder="Новый тег..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addTag(input)
            }
          }}
        />
        <button type="button" className="btn btn-icon" onClick={() => addTag(input)} title="Добавить тег">
          +
        </button>
      </div>
      {avail.length > 0 && (
        <div className="tag-suggestions">
          {avail.map((s) => (
            <button key={s} type="button" className="tag-suggest-btn" onClick={() => addTag(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
