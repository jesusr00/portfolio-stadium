// 'files' is the build's same-origin allowlist, with sizes and content hashes.
const mediaCache = caches.open("portfolio-stadium-media-v2")
const inFlight = new Map()
let storageError
function storageUnavailable(error) {
  return ["QuotaExceededError", "SecurityError", "InvalidStateError"].includes(
    error.name
  )
}
const keyFor = (path) => path + "?revision=" + files[path][1]

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()))
async function dropOutdatedRevisions() {
  const cache = await mediaCache
  for (const request of await cache.keys()) {
    const url = new URL(request.url)
    if (files[url.pathname]?.[1] !== url.searchParams.get("revision"))
      await cache.delete(request)
  }
}

self.addEventListener("activate", (event) =>
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.delete("portfolio-stadium-media-v1"),
      dropOutdatedRevisions().catch(() => {}),
    ])
  )
)

async function downloadMedia(path, cache, signal) {
  if (await cache.match(keyFor(path))) return
  signal.throwIfAborted()
  if (storageError) throw storageError
  // Reuse the document's HTTP cache. Only an outdated copy needs a fresh request.
  for (const policy of ["force-cache", "reload"]) {
    const candidate = await fetch(path, { cache: policy, signal })
    if (candidate.status !== 200) continue
    const bytes = await candidate.clone().arrayBuffer()
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))
    const tag = Array.from(digest.slice(0, 10), (byte) =>
      byte.toString(16).padStart(2, "0")
    ).join("")
    if (tag !== files[path][1]) continue
    signal.throwIfAborted()
    try {
      await cache.put(keyFor(path), candidate)
    } catch (error) {
      if (storageUnavailable(error)) storageError = error
      throw error
    }
    return
  }
  throw new Error("Media unavailable or outdated: " + path)
}

// A visible image or another tab can need the same file as the preload queue.
async function storeMedia(path, cache, signal) {
  signal.throwIfAborted()
  let task = inFlight.get(path)
  if (!task) {
    const controller = new AbortController()
    task = {
      controller,
      done: downloadMedia(path, cache, controller.signal),
      users: 0,
    }
    inFlight.set(path, task)
  }
  task.users++
  let released = false
  function release() {
    if (released) return
    released = true
    if (--task.users === 0) {
      inFlight.delete(path)
      task.controller.abort()
    }
  }
  signal.addEventListener("abort", release, { once: true })
  try {
    await task.done
    signal.throwIfAborted()
  } finally {
    signal.removeEventListener("abort", release)
    release()
  }
}

async function withRange(response, range) {
  if (!range) return response
  const match = /^bytes=(\d*)-(\d*)$/.exec(range)
  if (!match || (!match[1] && !match[2])) return response
  const blob = await response.blob()
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, blob.size - Number(match[2]))
  const end =
    match[1] && match[2]
      ? Math.min(blob.size - 1, Number(match[2]))
      : blob.size - 1
  if (start > end || start >= blob.size) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + blob.size },
    })
  }
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": blob.type,
      "Content-Range": "bytes " + start + "-" + end + "/" + blob.size,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  })
}

self.addEventListener("fetch", (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !Object.hasOwn(files, url.pathname)
  )
    return
  event.respondWith(
    (async () => {
      const cache = await mediaCache
      const key = keyFor(url.pathname)
      let response = await cache.match(key)
      if (!response) {
        await storeMedia(url.pathname, cache, request.signal)
        response = await cache.match(key)
      }
      return withRange(response, request.headers.get("range"))
    })().catch(() => {
      request.signal.throwIfAborted()
      return fetch(request)
    })
  )
})

self.addEventListener("message", (event) => {
  const port = event.ports[0]
  if (!port) return
  const path = event.data?.path
  if (
    event.data?.type !== "stadium:prepare-file" ||
    !Object.hasOwn(files, path)
  ) {
    // Outdated clients cannot start a catalogue-wide warm.
    port.postMessage({ failed: true })
    port.close()
    return
  }
  const controller = new AbortController()
  port.onmessage = ({ data }) => {
    if (data === "cancel") controller.abort()
  }
  event.waitUntil(
    mediaCache
      .then((cache) => storeMedia(path, cache, controller.signal))
      .then(() => {
        if (!controller.signal.aborted) port.postMessage({ done: true })
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          port.postMessage({
            failed: true,
            storageUnavailable: storageUnavailable(error),
          })
      })
      .finally(() => port.close())
  )
})
