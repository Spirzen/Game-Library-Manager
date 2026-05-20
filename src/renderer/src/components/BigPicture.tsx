import { useCallback, useEffect, useRef, useState } from 'react'
import type { Game } from '../../../shared/types'
import { useGameArtwork } from '../hooks/useGameArtwork'

interface Props {
  games: Game[]
  onClose: () => void
  onSelect: (game: Game) => void
  onLaunch: (game: Game) => void
}

function BigPictureTile({
  game,
  focused,
  onClick
}: {
  game: Game
  focused: boolean
  onClick: () => void
}) {
  const artwork = useGameArtwork(game)
  const ref = useRef<article>(null)

  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [focused])

  return (
    <article
      ref={ref}
      className={`bp-tile ${focused ? 'bp-tile-focused' : ''}`}
      onClick={onClick}
    >
      <div className="bp-tile-cover">
        {artwork ? <img src={artwork} alt="" /> : <span>{game.name.charAt(0)}</span>}
      </div>
      <p className="bp-tile-title">{game.name}</p>
    </article>
  )
}

export function BigPicture({ games, onClose, onSelect, onLaunch }: Props) {
  const [index, setIndex] = useState(0)
  const cols = 4
  const focusedGame = games[index]

  const move = useCallback(
    (delta: number) => {
      if (!games.length) return
      setIndex((i) => (i + delta + games.length) % games.length)
    },
    [games.length]
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          onClose()
          break
        case 'ArrowRight':
          move(1)
          break
        case 'ArrowLeft':
          move(-1)
          break
        case 'ArrowDown':
          move(cols)
          break
        case 'ArrowUp':
          move(-cols)
          break
        case 'Enter':
          if (focusedGame) onLaunch(focusedGame)
          break
        case ' ':
          e.preventDefault()
          if (focusedGame) onSelect(focusedGame)
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [move, onClose, onLaunch, onSelect, focusedGame, cols])

  return (
    <div className="big-picture">
      <header className="bp-header">
        <h2>Big Picture</h2>
        <span className="bp-hints">←→↑↓ навигация · Enter играть · Esc выход</span>
        <button type="button" className="btn" onClick={onClose}>
          ✕
        </button>
      </header>
      <div className="bp-grid">
        {games.map((game, i) => (
          <BigPictureTile
            key={game.id}
            game={game}
            focused={i === index}
            onClick={() => {
              setIndex(i)
              onSelect(game)
            }}
          />
        ))}
      </div>
      {focusedGame && (
        <footer className="bp-footer">
          <span>{focusedGame.name}</span>
          <button type="button" className="btn btn-primary" onClick={() => onLaunch(focusedGame)}>
            ▶ Играть
          </button>
        </footer>
      )}
    </div>
  )
}
