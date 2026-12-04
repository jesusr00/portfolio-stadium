import type { NextRequest } from "next/server"
import { startSignIn } from "@/lib/session"

export function GET(request: NextRequest) {
  return startSignIn(request.nextUrl.searchParams.get("volver"))
}
