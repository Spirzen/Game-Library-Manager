import { useGameArtwork } from '../hooks/useGameArtwork'
import type { Game } from '../../../shared/types'

interface Props {
  game: Game | null
}

function HeroImage({ game }: { game: Game }) {
  const artwork = useGameArtwork(game)
  if (!artwork) return null

  return (
    <div className="hero-backdrop" aria-hidden>
      <img src={artwork} alt="" className="hero-backdrop-img" />
      <div className="hero-backdrop-gradient" />
    </div>
  )
}

export function HeroBackdrop({ game }: Props) {
  if (!game) return null
  return <HeroImage game={game} />
}
