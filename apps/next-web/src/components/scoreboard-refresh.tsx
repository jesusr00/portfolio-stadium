"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

// Re-renders the server page whenever the standings change.
export function ScoreboardRefresh() {
  const router = useRouter()
  useEffect(() => {
    const events = new EventSource("/api/standings/events")
    let connected = false
    events.onmessage = () => router.refresh()
    // A reconnect may have missed updates.
    events.onopen = () => {
      if (connected) router.refresh()
      connected = true
    }
    return () => events.close()
  }, [router])
  return null
}
