// 'files' is the build's same-origin allowlist, with sizes and content hashes.
const mediaCache = caches.open("portfolio-stadium-media-v1")
const inFlight = new Map()
let storageError
function storageUnavailable(error) {
  return ["QuotaExceededError", "SecurityError", "InvalidStateError"].includes(
    error.name
  )
}
const keyFor = (path) => path + "?revision=" + files[path][1]

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim())
)

async function storeMedia(path, cache) {
  if (inFlight.has(path)) return inFlight.get(path)
  const download = (async () => {
    if (await cache.match(keyFor(path))) return
    if (storageError) throw storageError
    const response = await fetch(path, { cache: "no-cache" })
    if (response.status !== 200) throw new Error("Media unavailable: " + path)
    const bytes = await response.clone().arrayBuffer()
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))
    const tag = Array.from(digest.slice(0, 10), (byte) =>
      byte.toString(16).padStart(2, "0")
    ).join("")
    if (tag !== files[path][1])
      throw new Error("Media version changed: " + path)
    try {
      await cache.put(keyFor(path), response)
    } catch (error) {
      if (storageUnavailable(error)) storageError = error
      throw error
    }
  })()
  inFlight.set(path, download)
  try {
    await download
  } finally {
    inFlight.delete(path)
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
        await storeMedia(url.pathname, cache)
        response = await cache.match(key)
      }
      return withRange(response, request.headers.get("range"))
    })().catch(() => fetch(request))
  )
})

let latestWarm = 0
async function warm(port, paths) {
  const generation = ++latestWarm
  let cancelled = false
  port.onmessage = (event) => {
    if (event.data === "cancel") cancelled = true
  }
  const cache = await mediaCache
  const cached = new Set((await cache.keys()).map((request) => request.url))
  const assets = new Set(paths)
  if (!assets.size || [...assets].some((path) => !Object.hasOwn(files, path)))
    throw new Error("Invalid media selection")
  const currentKeys = new Set()
  const pending = []
  let total = 0,
    complete = 0,
    percent = -1
  for (const path of assets) {
    const key = new URL(keyFor(path), self.location.origin).href
    currentKeys.add(key)
    total += files[path][0]
    if (cached.has(key)) complete += files[path][0]
    else pending.push(path)
  }
  function report() {
    const value = Math.floor((100 * complete) / total)
    if (value !== percent) port.postMessage({ percent: value })
    percent = value
  }
  report()
  async function run() {
    while (!cancelled && pending.length) {
      const path = pending.shift()
      try {
        await storeMedia(path, cache)
      } catch {
        await storeMedia(path, cache)
      }
      complete += files[path][0]
      report()
    }
  }
  const results = await Promise.allSettled(
    Array.from({ length: 6 }, async () => {
      try {
        await run()
      } catch (error) {
        pending.length = 0
        throw error
      }
    })
  )
  if (cancelled) return
  const failure = results.find((result) => result.status === "rejected")
  if (failure) throw failure.reason
  if (
    generation === latestWarm &&
    self.registration.active?.scriptURL === self.location.href
  ) {
    for (const key of cached) if (!currentKeys.has(key)) await cache.delete(key)
  }
  port.postMessage({ done: true })
}

self.addEventListener("message", (event) => {
  const port = event.ports[0]
  if (!port) return
  if (event.data === "stadium:warm") {
    // An open tab with the old protocol can reload into the selective loader.
    port.postMessage({ failed: true })
    port.close()
    return
  }
  if (event.data?.type !== "stadium:warm" || !Array.isArray(event.data.paths))
    return
  event.waitUntil(
    warm(port, event.data.paths)
      .catch((error) =>
        port.postMessage({
          failed: true,
          storageUnavailable: storageUnavailable(error),
        })
      )
      .finally(() => port.close())
  )
})
