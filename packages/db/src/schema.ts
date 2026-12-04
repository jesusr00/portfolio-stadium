import { sql } from "drizzle-orm"
import {
  check,
  boolean,
  customType,
  integer,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"

export const trainers = pgTable(
  "trainers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    aliasKey: text("alias_key").unique(),
    authIssuer: text("auth_issuer"),
    authSubject: text("auth_subject"),
  },
  (t) => [
    unique("trainers_auth_identity_unique").on(t.authIssuer, t.authSubject),
  ]
)

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  trainerId: uuid("trainer_id")
    .notNull()
    .references(() => trainers.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
})

export const portfolios = pgTable("portfolios", {
  ownerId: uuid("owner_id")
    .primaryKey()
    .references(() => trainers.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  publishedName: text("published_name"),
  preview: customType<{ data: Buffer }>({ dataType: () => "bytea" })("preview"),
})

export const ballots = pgTable(
  "ballots",
  {
    voterId: uuid("voter_id")
      .primaryKey()
      .references(() => trainers.id, { onDelete: "cascade" }),
    first: uuid("first")
      .notNull()
      .references(() => portfolios.ownerId),
    second: uuid("second")
      .notNull()
      .references(() => portfolios.ownerId),
    third: uuid("third")
      .notNull()
      .references(() => portfolios.ownerId),
  },
  (t) => [
    check(
      "three_distinct_choices",
      sql`${t.first} <> ${t.second} AND ${t.first} <> ${t.third} AND ${t.second} <> ${t.third}`
    ),
    check(
      "only_other_portfolios",
      sql`${t.voterId} NOT IN (${t.first}, ${t.second}, ${t.third})`
    ),
  ]
)

export const feedback = pgTable(
  "feedback",
  {
    authorId: uuid("author_id")
      .notNull()
      .references(() => trainers.id, { onDelete: "cascade" }),
    submissionId: uuid("submission_id").notNull(),
    recipientId: uuid("recipient_id")
      .notNull()
      .references(() => portfolios.ownerId, { onDelete: "cascade" }),
    comment: text("comment").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.authorId, t.submissionId] }),
    index("feedback_inbox_idx").on(t.recipientId, t.createdAt),
    check("feedback_other_portfolio", sql`${t.authorId} <> ${t.recipientId}`),
    check(
      "feedback_comment_length",
      sql`char_length(btrim(${t.comment})) between 1 and 2000`
    ),
  ]
)

export const competition = pgTable(
  "competition",
  {
    id: integer("id").primaryKey(),
    closed: boolean("closed").notNull().default(false),
  },
  (t) => [check("single_competition", sql`${t.id} = 1`)]
)

export const ratings = pgTable(
  "ratings",
  {
    voterId: uuid("voter_id")
      .notNull()
      .references(() => trainers.id),
    recipientId: uuid("recipient_id")
      .notNull()
      .references(() => portfolios.ownerId),
    stars: integer("stars").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.voterId, t.recipientId] }),
    check("rating_range", sql`${t.stars} between 1 and 5`),
    check("rating_other_portfolio", sql`${t.voterId} <> ${t.recipientId}`),
  ]
)
