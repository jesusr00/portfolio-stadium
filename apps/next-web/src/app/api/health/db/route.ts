import { checkDatabase } from "@workspace/db"

export const runtime = "nodejs"

export async function GET() {
  try {
    await checkDatabase()
    return Response.json({ ok: true })
  } catch {
    return Response.json({ ok: false }, { status: 503 })
  }
}
