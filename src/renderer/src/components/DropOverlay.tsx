interface Props {
  active: boolean
}

export function DropOverlay({ active }: Props) {
  if (!active) return null
  return (
    <div className="drop-overlay">
      <div className="drop-overlay-inner">
        <span className="drop-icon">📂</span>
        <p>Отпустите — добавим .exe или отсканируем папку</p>
      </div>
    </div>
  )
}
