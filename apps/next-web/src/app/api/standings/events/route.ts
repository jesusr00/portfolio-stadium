import { subscribeToStandings } from "@workspace/db/standings-events"

export const dynamic = "force-dynamic"
export function GET(request: Request) {
  const encoder = new TextEncoder()
  let dispose: ((close: boolean) => void) | undefined
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text))
      send("retry: 1500\n\n")
      const unsubscribe = subscribeToStandings(() => send("data: update\n\n"))
      const heartbeat = setInterval(() => send(": heartbeat\n\n"), 20000)
      const abort = () => dispose?.(true)
      dispose = (close) => {
        if (!dispose) return
        dispose = undefined
        clearInterval(heartbeat)
        unsubscribe()
        request.signal.removeEventListener("abort", abort)
        if (close) controller.close()
      }
      request.signal.addEventListener("abort", abort, { once: true })
      if (request.signal.aborted) abort()
    },
    cancel() {
      dispose?.(false)
    },
  })
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  })
}
