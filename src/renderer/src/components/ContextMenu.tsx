import { useEffect, useRef, useState } from 'react'

export interface ContextMenuItem {
  id: string
  label: string
  icon?: string
  danger?: boolean
  disabled?: boolean
  separator?: boolean
  checked?: boolean
  onClick: () => void
}

export interface ContextMenuTagsSection {
  gameTags: string[]
  allTags: string[]
  onToggleTag: (tag: string) => void
  onAddTag: (tag: string) => void
}

interface Props {
  x: number
  y: number
  items: ContextMenuItem[]
  tagsSection?: ContextMenuTagsSection
  onClose: () => void
}

function normTag(t: string): string {
  return t.trim().toLowerCase()
}

export function ContextMenu({ x, y, items, tagsSection, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [newTag, setNewTag] = useState('')

  useEffect(() => {
    const onPointer = (e: MouseEvent) => {
      if (ref.current?.contains(e.target as Node)) return
      onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('mousedown', onPointer)
    window.addEventListener('scroll', onClose, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onPointer)
      window.removeEventListener('scroll', onClose, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    let left = x
    let top = y
    if (left + rect.width > window.innerWidth - 8) left = window.innerWidth - rect.width - 8
    if (top + rect.height > window.innerHeight - 8) top = window.innerHeight - rect.height - 8
    el.style.left = `${Math.max(8, left)}px`
    el.style.top = `${Math.max(8, top)}px`
  }, [x, y, items, tagsSection, newTag])

  const submitNewTag = () => {
    const tag = newTag.trim()
    if (!tag) return
    tagsSection?.onAddTag(tag)
    setNewTag('')
  }

  const gameTagSet = new Set((tagsSection?.gameTags ?? []).map(normTag))

  return (
    <div className="ctx-menu-backdrop">
      <nav ref={ref} className="ctx-menu" style={{ left: x, top: y }} role="menu">
        {items.map((item) =>
          item.separator ? (
            <div key={item.id} className="ctx-separator" />
          ) : (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className={`ctx-item ${item.danger ? 'ctx-danger' : ''} ${item.checked ? 'ctx-checked' : ''}`}
              disabled={item.disabled}
              onClick={() => {
                if (item.disabled) return
                item.onClick()
                onClose()
              }}
            >
              {item.icon && <span className="ctx-icon">{item.icon}</span>}
              {item.checked && <span className="ctx-check">✓</span>}
              {item.label}
            </button>
          )
        )}

        {tagsSection && (
          <>
            <div className="ctx-separator" />
            <div className="ctx-tags-section" onClick={(e) => e.stopPropagation()}>
              <div className="ctx-tags-heading">Теги</div>
              {tagsSection.allTags.length === 0 && (
                <p className="ctx-tags-empty">Пока нет тегов в библиотеке</p>
              )}
              {tagsSection.allTags.map((tag) => {
                const on = gameTagSet.has(normTag(tag))
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`ctx-item ctx-tag-item ${on ? 'ctx-checked' : ''}`}
                    onClick={() => tagsSection.onToggleTag(tag)}
                  >
                    <span className="ctx-check">{on ? '✓' : ''}</span>
                    {tag}
                  </button>
                )
              })}
              <div className="ctx-tag-add">
                <input
                  className="ctx-tag-input"
                  placeholder="Новый тег..."
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      submitNewTag()
                    }
                  }}
                />
                <button type="button" className="btn btn-sm" onClick={submitNewTag}>
                  +
                </button>
              </div>
            </div>
          </>
        )}
      </nav>
    </div>
  )
}
