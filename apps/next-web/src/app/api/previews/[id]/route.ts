import { findPortfolio, getPreview } from "@workspace/db/league"
import { cachedOpenGraphPreview } from "@/lib/open-graph-preview"

export async function GET(
  request: Request,
  context: RouteContext<"/api/previews/[id]">
) {
  const { id } = await context.params
  if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id))
    return new Response(null, { status: 404 })
  const og = new URL(request.url).searchParams.get("source") === "og"
  let image: Buffer | null | undefined
  if (og) {
    const entry = await findPortfolio(id)
    const encoded = entry && (await cachedOpenGraphPreview(entry.url))
    if (encoded) image = Buffer.from(encoded, "base64")
  } else {
    image = await getPreview(id)
  }
  if (!image) return new Response(null, { status: 404 })
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=60",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
