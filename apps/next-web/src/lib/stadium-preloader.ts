type Files = Record<string, [number, string]>
export type MediaProgress = { percent: number; ready: boolean; failed: boolean }

// One queue per visit. Updating the roster keeps any queued or active work that
// is still wanted and cancels only downloads whose last assignment disappeared.
export function createStadiumPreloader(
  load: (path: string, signal: AbortSignal) => Promise<void>,
  report: (progress: MediaProgress) => void
) {
  let selected: Files = {}
  const running = new Map<string, AbortController>()
  const prepared = new Set<string>()
  const failed = new Set<string>()
  let pending: string[] = []
  let total = 0
  let complete = 0

  function advance() {
    while (running.size < 6 && pending.length) {
      const path = pending.shift()!
      const request = new AbortController()
      running.set(path, request)
      void load(path, request.signal)
        .then(() => {
          if (request.signal.aborted) return
          prepared.add(path)
          complete += selected[path][0]
        })
        .catch(() => {
          if (!request.signal.aborted) failed.add(path)
        })
        .finally(() => {
          if (running.get(path) !== request) return
          running.delete(path)
          advance()
        })
    }
    report({
      percent: total ? Math.floor((100 * complete) / total) : 100,
      ready: running.size === 0 && pending.length === 0 && failed.size === 0,
      failed: failed.size > 0,
    })
  }

  return function select(files: Files) {
    selected = files
    for (const [path, request] of running) {
      if (!Object.hasOwn(files, path)) {
        running.delete(path)
        request.abort()
      }
    }
    failed.clear()
    pending = []
    total = 0
    complete = 0
    for (const [path, [bytes]] of Object.entries(files)) {
      total += bytes
      if (prepared.has(path)) complete += bytes
      else if (!running.has(path)) pending.push(path)
    }
    advance()
  }
}
