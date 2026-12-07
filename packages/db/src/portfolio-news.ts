import { eq, sql } from "drizzle-orm"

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
      .for("key share")
    if (!portfolio) return "missing" as const
    // Replacing the row cascades to its views, so everyone sees the notice again.
    await tx.delete(portfolioNews).where(eq(portfolioNews.ownerId, ownerId))
    await tx.insert(portfolioNews).values({ ownerId, body })
    await tx.execute(sql`notify stadium_standings`)
    return "published" as const
  })
}

export async function markNewsSeen(viewerId: string, newsId: string) {
  // An outdated id matches no news, so it is ignored.
  await getDb()
    .insert(newsViews)
    .select(
      getDb()
        .select({
          viewerId: sql<string>`${viewerId}::uuid`.as("viewer_id"),
          newsId: portfolioNews.id,
        })
        .from(portfolioNews)
        .where(eq(portfolioNews.id, newsId))
    )
    .onConflictDoNothing()
}

export async function seenNews(viewerId: string) {
  const rows = await getDb()
    .select({ newsId: newsViews.newsId })
    .from(newsViews)
    .where(eq(newsViews.viewerId, viewerId))
  return rows.map((row) => row.newsId)
}
