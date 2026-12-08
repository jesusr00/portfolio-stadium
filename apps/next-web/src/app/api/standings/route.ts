import { myRatings, standings } from "@workspace/db/league"
import { currentTrainer } from "@/lib/session"

export async function GET(request: Request) {
  const viewer = new URL(request.url).searchParams.has("mine")
    ? await currentTrainer()
    : null
  const [snapshot, ratings] = await Promise.all([
    standings(viewer?.id),
    viewer ? myRatings(viewer.id) : undefined,
  ])
  return Response.json(
    { ...snapshot, ratings },
    { headers: { "Cache-Control": "private, no-store" } }
  )
}
