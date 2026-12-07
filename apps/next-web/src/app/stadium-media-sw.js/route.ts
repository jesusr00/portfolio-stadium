import {
  stadiumMediaManifest,
  workerSource,
} from "@/lib/stadium-media-manifest"

export const dynamic = "force-static"

export async function GET() {
  const [{ files }, source] = await Promise.all([
    stadiumMediaManifest(),
    workerSource(),
  ])
  return new Response(
    "const files = " + JSON.stringify(files) + ";\n" + source,
    {
      headers: {
        "Content-Type": "application/javascript",
        "Cache-Control": "no-cache",
      },
    }
  )
}
