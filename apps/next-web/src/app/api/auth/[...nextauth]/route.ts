import { handlers, isAuthConfigured } from "@/auth"
import type { NextRequest } from "next/server"

function unavailable() {
  return Response.json({ error: "Authentication unavailable" }, { status: 503 })
}

export function GET(request: NextRequest) {
  return isAuthConfigured() ? handlers.GET(request) : unavailable()
}

export function POST(request: NextRequest) {
  return isAuthConfigured() ? handlers.POST(request) : unavailable()
}
