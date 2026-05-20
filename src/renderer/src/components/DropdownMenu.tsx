import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface DropdownItem {
  id: string
  label: string
  onClick: () => void
  disabled?: boolean
  accent?: boolean
  dividerBefore?: boolean
}

interface Props {
  label: string
  items: DropdownItem[]
  open: boolean
  onOpenChange: (open: boolean) => void
  variant?: 'default' | 'primary'
  title?: string
  children?: ReactNode
}

export function DropdownMenu({
  label,
  items,
  open,
  onOpenChange,
  variant = 'default',
  title,
  children
}: Props) {
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, minWidth: 200 })

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return
    const r = triggerRef.current.getBoundingClientRect()
    const minWidth = Math.max(200, r.width)
    let left = r.left
    let top = r.bottom + 4
    if (left + minWidth > window.innerWidth - 8) {
      left = window.innerWidth - minWidth - 8
    }
    setMenuPos({ top, left: Math.max(8, left), minWidth })
  }, [open, items.length])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node
      if (rootRef.current?.contains(t) || menuRef.current?.contains(t)) return
      onOpenChange(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    const onScroll = () => onOpenChange(false)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
    }
  }, [open, onOpenChange])

  const run = (item: DropdownItem) => {
    if (item.disabled) return
    onOpenChange(false)
    item.onClick()
  }

  const menu =
    open &&
    createPortal(
      <div
        id={menuId}
        ref={menuRef}
        className="dropdown-menu dropdown-menu-portal"
        role="menu"
        style={{
          position: 'fixed',
          top: menuPos.top,
          left: menuPos.left,
          minWidth: menuPos.minWidth
        }}
      >
        {children}
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            className={`dropdown-item ${item.accent ? 'dropdown-item-accent' : ''}`}
            disabled={item.disabled}
            onClick={() => run(item)}
            style={
              item.dividerBefore
                ? { marginTop: 4, borderTop: '1px solid var(--border)' }
                : undefined
            }
          >
            {item.label}
          </button>
        ))}
      </div>,
      document.body
    )

  return (
    <div className="dropdown" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`btn dropdown-trigger ${variant === 'primary' ? 'btn-primary' : ''}`}
        title={title}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={() => onOpenChange(!open)}
      >
        {label}
        <span className="dropdown-caret" aria-hidden>
          ▼
        </span>
      </button>
      {menu}
    </div>
  )
}
