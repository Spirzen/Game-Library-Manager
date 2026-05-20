interface Props {
  value: number
  onChange?: (value: number) => void
  size?: 'sm' | 'md'
  title?: string
}

export function StarRating({ value, onChange, size = 'md', title }: Props) {
  const stars = [1, 2, 3, 4, 5]
  const interactive = !!onChange

  return (
    <div
      className={`star-rating star-rating-${size} ${interactive ? 'star-rating-interactive' : ''}`}
      title={title ?? (interactive ? 'Оценка 1–5' : undefined)}
      role={interactive ? 'group' : 'img'}
      aria-label={value > 0 ? `Оценка ${value} из 5` : 'Без оценки'}
    >
      {stars.map((n) => {
        const filled = n <= value
        return (
          <button
            key={n}
            type="button"
            className={`star-btn ${filled ? 'filled' : ''}`}
            disabled={!interactive}
            onClick={(e) => {
              e.stopPropagation()
              if (!onChange) return
              onChange(value === n ? 0 : n)
            }}
            onMouseDown={(e) => e.stopPropagation()}
            aria-label={`${n} звёзд`}
          >
            ★
          </button>
        )
      })}
    </div>
  )
}
