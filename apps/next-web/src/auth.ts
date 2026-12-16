import "server-only"

import { createHash } from "node:crypto"
import { getDb } from "@workspace/db"
import { upsertTrainer } from "@workspace/db/league"
import {
  authAccounts,
  authSessions,
  authUsers,
  authVerifications,
} from "@workspace/db/schema"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { APIError } from "better-auth/api"
import { nextCookies } from "better-auth/next-js"
import { genericOAuth, keycloak } from "better-auth/plugins/generic-oauth"

function identityKey(issuer: string, subject: string) {
  return createHash("sha256")
    .update(JSON.stringify([issuer, subject]))
    .digest("hex")
}

function createAuth({
  baseURL,
  secret,
  issuer,
  clientId,
  clientSecret,
}: {
  baseURL: string
  secret: string
  issuer: string
  clientId: string
  clientSecret: string
}) {
  return betterAuth({
    baseURL,
    secret,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: authUsers,
        session: authSessions,
        account: authAccounts,
        verification: authVerifications,
      },
      transaction: true,
    }),
    onAPIError: { errorURL: new URL("/?error=signin", baseURL).href },
    session: { expiresIn: 30 * 24 * 60 * 60, disableSessionRefresh: true },
    account: {
      accountLinking: { enabled: false },
      encryptOAuthTokens: true,
    },
    user: {
      additionalFields: { trainerId: { type: "string", required: true } },
    },
    plugins: [
      genericOAuth({
        config: [
          {
            ...keycloak({
              issuer,
              clientId,
              clientSecret,
              pkce: true,
              disableProviderLogout: true,
              overrideUserInfo: true,
            }),
            requireIdTokenVerification: true,
            accountSubject: ({ profile }) =>
              typeof profile.sub === "string" && profile.sub
                ? identityKey(issuer, profile.sub)
                : "",
            async mapProfileToUser(profile) {
              const { sub, iss, given_name, email } = profile
              if (
                typeof sub !== "string" ||
                !sub ||
                (iss !== undefined && iss !== issuer)
              ) {
                throw new APIError("UNAUTHORIZED", {
                  message: "Invalid Keycloak identity",
                })
              }

              const firstName =
                typeof given_name === "string" ? given_name.trim() : ""
              const trainer = await upsertTrainer(
                issuer,
                sub,
                firstName || "Participante",
                typeof email === "string" ? email : null
              )
              return {
                name: trainer.name,
                trainerId: trainer.id,
                // Better Auth requires an email. League identity comes from the issuer and subject.
                email: `${identityKey(issuer, sub)}@auth.invalid`,
                emailVerified: false,
              }
            },
          },
        ],
      }),
      nextCookies(),
    ],
  })
}

let auth: ReturnType<typeof createAuth> | undefined

export function getAuth() {
  const {
    AUTH_URL: baseURL,
    AUTH_SECRET: secret,
    AUTH_KEYCLOAK_ISSUER: issuer,
    AUTH_KEYCLOAK_ID: clientId,
    AUTH_KEYCLOAK_SECRET: clientSecret,
  } = process.env
  if (!baseURL || !secret || !issuer || !clientId || !clientSecret) return null
  return (auth ??= createAuth({
    baseURL,
    secret,
    issuer,
    clientId,
    clientSecret,
  }))
}
