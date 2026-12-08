import { and, eq, sql } from "drizzle-orm"

import { getDb } from "./index.ts"
import { whileOpen } from "./league.ts"
import { newsViews, portfolioNews, portfolios } from "./schema.ts"

export async function findNews(ownerId: string) {
  const [news] = await getDb()
    .select({ body: portfolioNews.body })
    .from(portfolioNews)
    .where(eq(portfolioNews.ownerId, ownerId))
  return news ?? null
}

export async function publishNews(ownerId: string, body: string) {
  return whileOpen(async (tx) => {
    const [portfolio] = await tx
      .select({ id: portfolios.ownerId })
      .from(portfolios)
      .where(eq(portfolios.ownerId, ownerId))
      // Serializes publishes per owner so the replace below cannot race.
      .for("no key update")
    if (!portfolio) return "missing" as const
    // Replacing the row cascades to its views, so everyone sees the notice again.
    await tx.delete(portfolioNews).where(eq(portfolioNews.ownerId, ownerId))
    await tx.insert(portfolioNews).values({ ownerId, body })
    await tx.execute(sql`notify stadium_standings`)
    return "published" as const
  })
}

export async function markNewsSeen(
  viewerId: string,
  ownerId: string,
  newsId?: string
) {
  // Records a view of the owner's current note, or of `newsId` only while it is
  // still current. The lock waits for a republish in progress, so a replaced
  // note is skipped instead of failing.
  await getDb()
    .insert(newsViews)
    .select(
      getDb()
        .select({
          viewerId: sql<string>`${viewerId}::uuid`.as("viewer_id"),
          newsId: portfolioNews.id,
        })
        .from(portfolioNews)
        .where(
          and(
            eq(portfolioNews.ownerId, ownerId),
            newsId ? eq(portfolioNews.id, newsId) : undefined
          )
        )
        .for("key share")
    )
    .onConflictDoNothing()
}
