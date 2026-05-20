import { useMemo, useState } from 'react'
import type { Game } from '../../../shared/types'

const WHEEL_COLORS = [
  '#00ff88',
  '#00cc6a',
  '#00aa55',
  '#33ffaa',
  '#66ffbb',
  '#00ffcc',
  '#00dd77',
  '#22ff99',
  '#44ffaa',
  '#11ee88',
  '#55ffcc',
  '#00bb66'
]

interface Props {
  pool: Game[]
  spinning: boolean
  rotation: number
}

export function RandomWheel({ pool, spinning, rotation }: Props) {
  const segments = useMemo(() => {
    if (!pool.length) return []
    const max = Math.min(pool.length, 12)
    const slice = pool.length <= max ? pool : shuffle([...pool]).slice(0, max)
    return slice
  }, [pool])

  const segmentAngle = segments.length ? 360 / segments.length : 30

  if (!segments.length) {
    return <div className="wheel-empty">Нет игр для колеса</div>
  }

  return (
    <div className={`wheel-wrap ${spinning ? 'wheel-spinning' : ''}`}>
      <div className="wheel-pointer" />
      <div
        className="wheel"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: spinning
            ? 'none'
            : 'transform 4s cubic-bezier(0.15, 0.85, 0.2, 1)'
        }}
      >
        <svg viewBox="0 0 200 200" className="wheel-svg">
          {segments.map((game, i) => {
            const start = i * segmentAngle - 90
            const end = start + segmentAngle
            const path = describeArc(100, 100, 92, start, end)
            const mid = start + segmentAngle / 2
            const labelPos = polar(100, 100, 62, mid)
            return (
              <g key={game.id}>
                <path d={path} fill={WHEEL_COLORS[i % WHEEL_COLORS.length]} opacity={0.85} />
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  fill="#030806"
                  fontSize="7"
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${mid + 90}, ${labelPos.x}, ${labelPos.y})`}
                >
                  {truncate(game.name, 14)}
                </text>
              </g>
            )
          })}
        </svg>
        <div className="wheel-hub" />
      </div>
    </div>
  )
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s
}

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function describeArc(
  x: number,
  y: number,
  radius: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polar(x, y, radius, endAngle)
  const end = polar(x, y, radius, startAngle)
  const large = endAngle - startAngle <= 180 ? '0' : '1'
  return `M ${x} ${y} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${large} 0 ${end.x} ${end.y} Z`
}

export function useWheelSpin() {
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)

  const spinToWinner = (segmentCount: number, winnerIndex: number): Promise<void> => {
    return new Promise((resolve) => {
      const segmentAngle = 360 / segmentCount
      const extra = 5 * 360
      const target = extra + (segmentCount - winnerIndex) * segmentAngle - segmentAngle / 2
      setSpinning(true)
      setRotation((r) => r + target)
      setTimeout(() => {
        setSpinning(false)
        resolve()
      }, 4200)
    })
  }

  return { rotation, spinning, spinToWinner }
}
