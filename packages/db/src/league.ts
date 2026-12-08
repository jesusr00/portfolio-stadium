import { and, asc, desc, eq, isNull, ne, notExists, sql } from "drizzle-orm"

import { rankingPokemon } from "./rank-pokemon.ts"
import { getDb } from "./index.ts"
import {
  competition,
  pokemonDraw,
  ratings,
  feedback,
  newsViews,
  portfolioNews,
  portfolios,
  trainers,
} from "./schema.ts"

export async function upsertTrainer(
  authIssuer: string,
  authSubject: string,
  name: string
) {
  const [trainer] = await getDb()
    .insert(trainers)
    .values({ authIssuer, authSubject, name })
    .onConflictDoUpdate({
      target: [trainers.authIssuer, trainers.authSubject],
      set: { name },
    })
    .returning({ id: trainers.id, name: trainers.name })
  return trainer
}

type Transaction = Parameters<
  Parameters<ReturnType<typeof getDb>["transaction"]>[0]
>[0]

export async function whileOpen<T>(write: (tx: Transaction) => Promise<T>) {
  return getDb().transaction(async (tx) => {
    const [state] = await tx
      .select()
      .from(competition)
      .where(eq(competition.id, 1))
      .for("share")
    if (!state || state.closed) return "closed" as const
    return write(tx)
  })
}

export async function isClosed() {
  const [state] = await getDb()
    .select()
    .from(competition)
    .where(eq(competition.id, 1))
  return state.closed
}

export async function isOrganizer(id: string) {
  const issuer = process.env.AUTH_KEYCLOAK_ISSUER
  const subject = process.env.COMPETITION_ORGANIZER_SUBJECT
  if (!issuer || !subject) return false
  const [match] = await getDb()
    .select({ id: trainers.id })
    .from(trainers)
    .where(
      and(
        eq(trainers.id, id),
        eq(trainers.authIssuer, issuer),
        eq(trainers.authSubject, subject)
      )
    )
  return Boolean(match)
}

export async function closeCompetition(id: string) {
  if (!(await isOrganizer(id))) return false
  await getDb().transaction(async (tx) => {
    await tx
      .update(competition)
      .set({ closed: true })
      .where(eq(competition.id, 1))
    await tx.execute(sql`notify stadium_standings`)
  })
  return true
}

const hasPreview = sql<boolean>`${portfolios.preview} is not null`
const previewVersion = sql<string>`${portfolios}.xmin::text`

export async function findPortfolio(ownerId: string) {
  const [entry] = await getDb()
    .select({ url: portfolios.url, hasPreview, previewVersion })
    .from(portfolios)
    .where(eq(portfolios.ownerId, ownerId))
  return entry ?? null
}

export async function getPreview(ownerId: string) {
  const [entry] = await getDb()
    .select({ image: portfolios.preview })
    .from(portfolios)
    .where(eq(portfolios.ownerId, ownerId))
  return entry?.image
}

export async function putPortfolio(
  ownerId: string,
  publishedName: string,
  url: string,
  preview?: Buffer
) {
  return whileOpen(async (tx) => {
    const values = { url, publishedName, preview }
    await tx
      .insert(portfolios)
      .values({ ownerId, ...values })
      .onConflictDoUpdate({ target: portfolios.ownerId, set: values })
    await tx.execute(sql`notify stadium_standings`)
  })
}

const displayName = sql<string>`coalesce(${portfolios.publishedName}, ${trainers.name})`

export async function listPortfolios() {
  return getDb()
    .select({
      id: trainers.id,
      name: displayName,
      url: portfolios.url,
      hasPreview,
    })
    .from(portfolios)
    .innerJoin(trainers, eq(trainers.id, portfolios.ownerId))
    .orderBy(asc(displayName), asc(trainers.id))
}

export async function myRatings(voterId: string) {
  return getDb()
    .select({ recipientId: ratings.recipientId, stars: ratings.stars })
    .from(ratings)
    .where(eq(ratings.voterId, voterId))
}

export const pendingEvaluationLimit = 3

export async function pendingEvaluations(voterId: string) {
  return getDb()
    .select({ id: portfolios.ownerId, name: displayName, url: portfolios.url })
    .from(portfolios)
    .innerJoin(trainers, eq(trainers.id, portfolios.ownerId))
    .leftJoin(
      ratings,
      and(
        eq(ratings.recipientId, portfolios.ownerId),
        eq(ratings.voterId, voterId)
      )
    )
    .where(and(ne(portfolios.ownerId, voterId), isNull(ratings.voterId)))
    .orderBy(sql`random()`)
    .limit(pendingEvaluationLimit)
}

export async function ratePortfolio(
  voterId: string,
  recipientId: string,
  stars: number | null
) {
  if (
    voterId === recipientId ||
    (stars !== null && (!Number.isInteger(stars) || stars < 1 || stars > 5))
  )
    return "invalid"
  return whileOpen(async (tx) => {
    await tx
      .select({ id: trainers.id })
      .from(trainers)
      .where(eq(trainers.id, voterId))
      .for("update")
    const match = and(
      eq(ratings.voterId, voterId),
      eq(ratings.recipientId, recipientId)
    )
    if (stars === null) {
      await tx.delete(ratings).where(match)
      await tx.execute(sql`notify stadium_standings`)
      return "saved"
    }
    const [target] = await tx
      .select({ id: portfolios.ownerId })
      .from(portfolios)
      .where(eq(portfolios.ownerId, recipientId))
    if (!target) return "invalid"
    const current = await tx
      .select({ id: ratings.recipientId })
      .from(ratings)
      .where(eq(ratings.voterId, voterId))
    if (current.length >= 3 && !current.some((r) => r.id === recipientId))
      return "limit"
    await tx
      .insert(ratings)
      .values({ voterId, recipientId, stars })
      .onConflictDoUpdate({
        target: [ratings.voterId, ratings.recipientId],
        set: { stars },
      })
    await tx.execute(sql`notify stadium_standings`)
    return "saved"
  })
}

// News is only listed for a signed-in viewer: never their own, nor one they opened.
export async function standings(viewerId?: string) {
  return getDb().transaction(
    async (tx) => {
      const [draw] = await tx
        .select({
          closed: competition.closed,
          seed: pokemonDraw.seed,
          votingStarted: pokemonDraw.votingStarted,
        })
        .from(competition)
        .innerJoin(pokemonDraw, eq(pokemonDraw.competitionId, competition.id))
      const total = sql<number>`coalesce(sum(${ratings.stars}),0)::int`
      const rows = await tx
        .select({
          id: portfolios.ownerId,
          name: displayName,
          url: portfolios.url,
          hasPreview,
          previewVersion,
          // Assign species in score order before shuffling the public rows.
          speciesIndex: sql<number>`(row_number() over (
            order by ${total} desc, ${portfolios.registrationOrder}
          ) - 1)::int`,
          registration: portfolios.registrationOrder,
          newsId: portfolioNews.id,
          newsBody: portfolioNews.body,
        })
        .from(portfolios)
        .innerJoin(trainers, eq(trainers.id, portfolios.ownerId))
        .leftJoin(ratings, eq(ratings.recipientId, portfolios.ownerId))
        .leftJoin(
          portfolioNews,
          viewerId
            ? and(
                eq(portfolioNews.ownerId, portfolios.ownerId),
                ne(portfolioNews.ownerId, viewerId),
                notExists(
                  tx
                    .select({ seen: sql`1` })
                    .from(newsViews)
                    .where(
                      and(
                        eq(newsViews.newsId, portfolioNews.id),
                        eq(newsViews.viewerId, viewerId)
                      )
                    )
                )
              )
            : sql`false`
        )
        .groupBy(
          portfolios.ownerId,
          trainers.name,
          sql`${portfolios}.xmin`,
          portfolioNews.ownerId
        )
        .orderBy(sql`random()`)
      const roster = rankingPokemon(
        [...rows]
          .sort((a, b) => a.speciesIndex - b.speciesIndex)
          .map((row) => row.registration),
        draw
      )
      const entries = rows.map(
        ({
          id,
          name,
          url,
          hasPreview,
          previewVersion,
          speciesIndex,
          newsId,
          newsBody,
        }) => {
          const media = roster[speciesIndex]
          return {
            id,
            name,
            url,
            hasPreview,
            previewVersion,
            pokemon: media?.name ?? null,
            media,
            news: newsId && newsBody ? { id: newsId, body: newsBody } : null,
          }
        }
      )
      return { closed: draw.closed, entries }
    },
    { isolationLevel: "repeatable read", accessMode: "read only" }
  )
}

export type Standings = Awaited<ReturnType<typeof standings>>

export async function receivedFeedback(recipientId: string) {
  return getDb()
    .select({
      authorId: feedback.authorId,
      submissionId: feedback.submissionId,
      author: trainers.name,
      comment: feedback.comment,
      createdAt: feedback.createdAt,
    })
    .from(feedback)
    .innerJoin(trainers, eq(feedback.authorId, trainers.id))
    .where(eq(feedback.recipientId, recipientId))
    .orderBy(
      desc(feedback.createdAt),
      asc(feedback.authorId),
      asc(feedback.submissionId)
    )
}

export async function addFeedback(
  authorId: string,
  recipientId: string,
  submissionId: string,
  comment: string
) {
  if (authorId === recipientId) return false
  return whileOpen(async (tx) => {
    const [recipient] = await tx
      .select({ id: portfolios.ownerId })
      .from(portfolios)
      .where(eq(portfolios.ownerId, recipientId))
      .for("key share")
    if (!recipient) return false
    await tx
      .insert(feedback)
      .values({ authorId, recipientId, submissionId, comment })
      .onConflictDoNothing({
        target: [feedback.authorId, feedback.submissionId],
      })
    return true
  })
}

export async function sentFeedback(authorId: string) {
  return getDb()
    .select({
      submissionId: feedback.submissionId,
      recipient: trainers.name,
      comment: feedback.comment,
    })
    .from(feedback)
    .innerJoin(trainers, eq(trainers.id, feedback.recipientId))
    .where(eq(feedback.authorId, authorId))
    .orderBy(desc(feedback.createdAt))
}

export async function editFeedback(
  authorId: string,
  submissionId: string,
  comment: string
) {
  return whileOpen(async (tx) => {
    const updated = await tx
      .update(feedback)
      .set({ comment })
      .where(
        and(
          eq(feedback.authorId, authorId),
          eq(feedback.submissionId, submissionId)
        )
      )
      .returning({ id: feedback.submissionId })
    return updated.length === 1
  })
}
