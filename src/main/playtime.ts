import { getLibrary, saveLibrary } from './store'

const activeSessions = new Map<number, { gameId: string; startedAt: number }>()

export function trackPlaySession(gameId: string, pid: number | undefined): void {
  if (!pid) return
  const startedAt = Date.now()
  activeSessions.set(pid, { gameId, startedAt })

  const timer = setInterval(() => {
    try {
      process.kill(pid, 0)
    } catch {
      clearInterval(timer)
      activeSessions.delete(pid)
      finalizeSession(gameId, startedAt)
    }
  }, 8000)
}

function finalizeSession(gameId: string, startedAt: number): void {
  const minutes = Math.max(1, Math.round((Date.now() - startedAt) / 60_000))
  const lib = getLibrary()
  const game = lib.games.find((g) => g.id === gameId)
  if (!game) return
  game.playTimeMinutes = (game.playTimeMinutes ?? 0) + minutes
  saveLibrary(lib)
}

export function recordLaunch(gameId: string): void {
  const lib = getLibrary()
  const game = lib.games.find((g) => g.id === gameId)
  if (!game) return
  game.lastPlayedAt = Date.now()
  game.playSessions = (game.playSessions ?? 0) + 1
  saveLibrary(lib)
}
