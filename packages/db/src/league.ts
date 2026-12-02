import { and, asc, desc, eq, gt, inArray } from "drizzle-orm"

import { getDb } from "./index.ts"
import { ballots, feedback, portfolios, sessions, trainers } from "./schema.ts"

export async function startSession(
  name: string,
  tokenHash: string,
  expiresAt: Date
) {
  const aliasKey = name.normalize("NFKC").toLowerCase()
  await getDb().transaction(async (tx) => {
    await tx
      .insert(trainers)
      .values({ name, aliasKey })
      .onConflictDoNothing({ target: trainers.aliasKey })
    const [trainer] = await tx
      .select({ id: trainers.id })
      .from(trainers)
      .where(eq(trainers.aliasKey, aliasKey))
    await tx
      .insert(sessions)
      .values({ tokenHash, trainerId: trainer.id, expiresAt })
  })
}

export async function findTrainer(tokenHash: string) {
  const [trainer] = await getDb()
    .select({ id: trainers.id, name: trainers.name })
    .from(sessions)
    .innerJoin(trainers, eq(sessions.trainerId, trainers.id))
    .where(
      and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date()))
    )
  return trainer ?? null
}

export async function endSession(tokenHash: string) {
  await getDb().delete(sessions).where(eq(sessions.tokenHash, tokenHash))
}

export async function findPortfolio(ownerId: string) {
  const [entry] = await getDb()
    .select()
    .from(portfolios)
    .where(eq(portfolios.ownerId, ownerId))
  return entry ?? null
}

export async function putPortfolio(ownerId: string, url: string) {
  await getDb()
    .insert(portfolios)
    .values({ ownerId, url })
    .onConflictDoUpdate({ target: portfolios.ownerId, set: { url } })
}

export async function listPortfolios() {
  return getDb()
    .select({ id: trainers.id, name: trainers.name, url: portfolios.url })
    .from(portfolios)
    .innerJoin(trainers, eq(trainers.id, portfolios.ownerId))
    .orderBy(asc(trainers.aliasKey))
}

export async function findBallot(voterId: string) {
  const [ballot] = await getDb()
    .select()
    .from(ballots)
    .where(eq(ballots.voterId, voterId))
  return ballot ?? null
}

export async function putBallot(
  voterId: string,
  choices: [string, string, string]
) {
  if (new Set(choices).size !== 3 || choices.includes(voterId)) return false
  const entries = await getDb()
    .select({ id: portfolios.ownerId })
    .from(portfolios)
    .where(inArray(portfolios.ownerId, choices))
  if (entries.length !== 3) return false
  const [first, second, third] = choices
  await getDb()
    .insert(ballots)
    .values({ voterId, first, second, third })
    .onConflictDoUpdate({
      target: ballots.voterId,
      set: { first, second, third },
    })
  return true
}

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
  return getDb().transaction(async (tx) => {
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
