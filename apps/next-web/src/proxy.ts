import { accessPath } from "@/lib/auth-routes"
import { readTrainer } from "@/lib/session"
import { NextResponse, type NextRequest } from "next/server"

export async function proxy(request: NextRequest) {
  if (await readTrainer(request.headers)) return
  const url = new URL(accessPath(request.nextUrl.pathname), request.url)
  return NextResponse.redirect(url, request.method === "POST" ? 303 : 307)
}

export const config = {
  matcher: [
    "/my-portfolio/:path*",
    "/vote/:path*",
    "/feedback/:path*",
    "/admin/:path*",
  ],
}
