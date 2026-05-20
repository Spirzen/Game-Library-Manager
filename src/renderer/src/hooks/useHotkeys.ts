import { useEffect, useRef } from 'react'

export interface HotkeyHandlers {
  onSearch?: () => void
  onRandom?: () => void
  onBigPicture?: () => void
  onPlaySelected?: () => void
  onEscape?: () => void
}

export function useHotkeys(handlers: HotkeyHandlers, enabled = true) {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  useEffect(() => {
    if (!enabled) return

    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const typing =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable

      if (e.key === 'Escape') {
        handlersRef.current.onEscape?.()
        return
      }

      if (typing) return

      if (e.ctrlKey && e.key === 'f') {
        e.preventDefault()
        handlersRef.current.onSearch?.()
      }
      if (e.ctrlKey && e.key === 'r') {
        e.preventDefault()
        handlersRef.current.onRandom?.()
      }
      if (e.key === 'F11') {
        e.preventDefault()
        handlersRef.current.onBigPicture?.()
      }
      if (e.key === 'Enter' && !e.ctrlKey && !e.shiftKey) {
        handlersRef.current.onPlaySelected?.()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])

  useEffect(() => {
    if (!enabled) return
    return window.api.onHotkeyRandom(() => handlersRef.current.onRandom?.())
  }, [enabled])
}
