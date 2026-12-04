import { getAuth } from "@/auth"
import type { NextRequest } from "next/server"

const callbackPath = "/api/auth/callback/keycloak"

function handleAuthRequest(request: NextRequest) {
  const auth = getAuth()
  if (!auth) {
    return Response.json(
      { error: "Authentication unavailable" },
      { status: 503 }
    )
  }

  const { pathname } = request.nextUrl
  if (request.method === "GET" && pathname === "/api/auth/providers") {
    // The deployment check uses this endpoint to validate the public callback.
    return Response.json({
      keycloak: {
        callbackUrl: new URL(callbackPath, auth.options.baseURL).href,
      },
    })
  }
  if (
    pathname === callbackPath ||
    (request.method === "GET" && pathname === "/api/auth/get-session")
  ) {
    return auth.handler(request)
  }
  return new Response(null, { status: 404 })
}

export { handleAuthRequest as GET, handleAuthRequest as POST }
