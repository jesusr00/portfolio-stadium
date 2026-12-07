import { stadiumMediaManifest } from "@/lib/stadium-media-manifest"

export const dynamic = "force-static"

export async function GET() {
  return Response.json(await stadiumMediaManifest(), {
    headers: { "Cache-Control": "no-cache" },
  })
}
