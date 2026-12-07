export const dynamic = "force-static"

// Retire the previous media worker in browsers that already installed it.
export function GET() {
  const source = `
    self.addEventListener("install", event => event.waitUntil(self.skipWaiting()))
    self.addEventListener("activate", event => event.waitUntil((async () => {
      await self.clients.claim()
      await caches.delete("portfolio-stadium-media-v1")
      await self.registration.unregister()
    })()))
    self.addEventListener("message", event => {
      event.ports[0]?.postMessage({ percent: 100, done: true })
    })
  `
  return new Response(source, {
    headers: {
      "Content-Type": "application/javascript",
      "Cache-Control": "no-cache",
    },
  })
}
