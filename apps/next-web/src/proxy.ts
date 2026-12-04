import { auth, isAuthConfigured } from "@/auth"
import { accessPath } from "@/lib/auth-routes"
import type { NextAuthRequest } from "next-auth"
import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server"

function redirectToAccess(request: NextRequest) {
  const url = new URL(accessPath(request.nextUrl.pathname), request.url)
  return NextResponse.redirect(url, request.method === "POST" ? 303 : 307)
}

const authorizeRequest: (
  request: NextAuthRequest,
  event: NextFetchEvent
) => Response | undefined = (request) => {
  if (!request.auth?.user?.id) return redirectToAccess(request)
}

const protect = auth(authorizeRequest)

export function proxy(request: NextRequest, event: NextFetchEvent) {
  return isAuthConfigured()
    ? protect(request, event)
    : redirectToAccess(request)
}

export const config = {
  matcher: ["/my-portfolio/:path*", "/vote/:path*", "/feedback/:path*"],
}
