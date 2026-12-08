"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

// Re-renders the server page whenever the standings change.
export function ScoreboardRefresh() {
  const router = useRouter()
  useEffect(() => {
    const events = new EventSource("/api/standings/events")
    events.onmessage = () => router.refresh()
    // Updates may arrive before the first connection or between reconnects.
    events.onopen = () => router.refresh()
    return () => events.close()
  }, [router])
  return null
}
