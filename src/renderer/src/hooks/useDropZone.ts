import { useCallback, useRef, useState } from 'react'

export function useDropZone(onDropPaths: (paths: string[]) => Promise<void>) {
  const [dragOver, setDragOver] = useState(false)
  const depthRef = useRef(0)

  const onDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    depthRef.current += 1
    setDragOver(true)
  }, [])

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    depthRef.current -= 1
    if (depthRef.current <= 0) {
      depthRef.current = 0
      setDragOver(false)
    }
  }, [])

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'copy'
  }, [])

  const onDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      depthRef.current = 0
      setDragOver(false)

      const paths: string[] = []
      for (const file of Array.from(e.dataTransfer.files)) {
        const f = file as File & { path?: string }
        if (f.path) paths.push(f.path)
      }
      if (paths.length) await onDropPaths(paths)
    },
    [onDropPaths]
  )

  return { dragOver, dragHandlers: { onDragEnter, onDragLeave, onDragOver, onDrop } }
}
