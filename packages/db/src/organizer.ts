import { and, asc, desc, eq, inArray, sql } from "drizzle-orm"

import { getDb } from "./index.ts"
import { displayName } from "./league.ts"
import { competition, portfolios, ratings, trainers } from "./schema.ts"

// One or more comma-separated emails, matched case-insensitively.
function organizerEmails(): string[] {
  return (process.env.COMPETITION_ORGANIZER_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

export async function isOrganizer(id: string): Promise<boolean> {
  const issuer = process.env.AUTH_KEYCLOAK_ISSUER
  const emails = organizerEmails()
  if (!issuer || !emails.length) return false
  const [match] = await getDb()
    .select({ id: trainers.id })
    .from(trainers)
    .where(
      and(
        eq(trainers.id, id),
        eq(trainers.authIssuer, issuer),
        inArray(sql`lower(${trainers.authEmail})`, emails)
      )
    )
  return Boolean(match)
}

export async function closeCompetition(id: string): Promise<boolean> {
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

export type ScoreboardEntry = {
  id: string
  name: string
  url: string
  votes: number
  stars: number
}

export type Scoreboard = {
  closed: boolean
  voters: number
  entries: ScoreboardEntry[]
}

// Same order as the public ranking: stars, then registration.
export async function scoreboard(): Promise<Scoreboard> {
  return getDb().transaction(
    async (tx) => {
      const [state] = await tx
        .select({ closed: competition.closed })
        .from(competition)
        .where(eq(competition.id, 1))
      const stars = sql<number>`coalesce(sum(${ratings.stars}), 0)::int`
      const entries = await tx
        .select({
          id: portfolios.ownerId,
          name: displayName,
          url: portfolios.url,
          votes: sql<number>`count(${ratings.voterId})::int`,
          stars,
        })
        .from(portfolios)
        .innerJoin(trainers, eq(trainers.id, portfolios.ownerId))
        .leftJoin(ratings, eq(ratings.recipientId, portfolios.ownerId))
        .groupBy(portfolios.ownerId, trainers.name)
        .orderBy(desc(stars), asc(portfolios.registrationOrder))
      const [{ voters }] = await tx
        .select({
          voters: sql<number>`count(distinct ${ratings.voterId})::int`,
        })
        .from(ratings)
      return { closed: state.closed, voters, entries }
    },
    { isolationLevel: "repeatable read", accessMode: "read only" }
  )
}
