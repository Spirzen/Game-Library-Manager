const MAX_CONCURRENT = 4
let active = 0
const pending: Array<() => void> = []

export function enqueueArtworkRequest<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const run = (): void => {
      active++
      fn()
        .then(resolve, reject)
        .finally(() => {
          active--
          const next = pending.shift()
          if (next) next()
        })
    }
    if (active < MAX_CONCURRENT) run()
    else pending.push(run)
  })
}
