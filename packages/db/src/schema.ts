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
    authEmail: text("auth_email"),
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

export const authUsers = pgTable("auth_users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull(),
  image: text("image"),
  trainerId: uuid("trainer_id")
    .notNull()
    .unique()
    .references(() => trainers.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
})

export const authSessions = pgTable(
  "auth_sessions",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
  },
  (t) => [index("auth_sessions_user_id_idx").on(t.userId)]
)

export const authAccounts = pgTable(
  "auth_accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    unique("auth_accounts_provider_account_unique").on(
      t.providerId,
      t.accountId
    ),
    index("auth_accounts_user_id_idx").on(t.userId),
  ]
)

export const authVerifications = pgTable(
  "auth_verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("auth_verifications_identifier_idx").on(t.identifier)]
)

export const portfolios = pgTable("portfolios", {
  ownerId: uuid("owner_id")
    .primaryKey()
    .references(() => trainers.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  registrationOrder: integer("registration_order")
    .notNull()
    .unique()
    .default(sql`public.next_portfolio_registration()`),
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
    dailyOwnerId: uuid("daily_owner_id").references(() => portfolios.ownerId, {
      onDelete: "set null",
    }),
    dailyExpiresAt: timestamp("daily_expires_at", { withTimezone: true }),
  },
  (t) => [check("single_competition", sql`${t.id} = 1`)]
)

export const pokemonDraw = pgTable("pokemon_draw", {
  competitionId: integer("competition_id")
    .primaryKey()
    .references(() => competition.id),
  seed: uuid("seed").defaultRandom().notNull(),
  votingStarted: boolean("voting_started").notNull().default(false),
})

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

export const portfolioNews = pgTable(
  "portfolio_news",
  {
    ownerId: uuid("owner_id")
      .primaryKey()
      .references(() => portfolios.ownerId, { onDelete: "cascade" }),
    // Each publish replaces the row, so the new id drops earlier views.
    id: uuid("id").defaultRandom().notNull().unique(),
    body: text("body").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "portfolio_news_body_length",
      sql`char_length(btrim(${t.body})) between 1 and 280`
    ),
  ]
)

export const newsViews = pgTable(
  "news_views",
  {
    viewerId: uuid("viewer_id")
      .notNull()
      .references(() => trainers.id, { onDelete: "cascade" }),
    newsId: uuid("news_id")
      .notNull()
      .references(() => portfolioNews.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.viewerId, t.newsId] })]
)
