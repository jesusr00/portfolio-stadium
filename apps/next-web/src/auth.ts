import { upsertTrainer } from "@workspace/db/league"
import NextAuth, { type DefaultSession } from "next-auth"
import Keycloak from "next-auth/providers/keycloak"

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & { id?: string }
  }
}

export function isAuthConfigured() {
  return Boolean(
    process.env.AUTH_URL &&
    process.env.AUTH_SECRET &&
    process.env.AUTH_KEYCLOAK_ID &&
    process.env.AUTH_KEYCLOAK_SECRET &&
    process.env.AUTH_KEYCLOAK_ISSUER
  )
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Keycloak({ checks: ["pkce", "state", "nonce"] })],
  session: { strategy: "jwt" },
  pages: { signIn: "/sign-in", error: "/" },
  callbacks: {
    async jwt({ token, account, profile, user }) {
      if (account) {
        const issuer = process.env.AUTH_KEYCLOAK_ISSUER
        if (
          account.provider !== "keycloak" ||
          !account.providerAccountId ||
          !issuer
        ) {
          return null
        }
        const username = profile?.preferred_username
        const name =
          typeof username === "string" && username
            ? username
            : user.name || "Participante"
        const trainer = await upsertTrainer(
          issuer,
          account.providerAccountId,
          name
        )
        token.trainerId = trainer.id
        token.name = trainer.name
      }
      return typeof token.trainerId === "string" ? token : null
    },
    session({ session, token }) {
      return {
        expires: session.expires,
        user: {
          id: typeof token.trainerId === "string" ? token.trainerId : undefined,
          name: token.name,
        },
      }
    },
  },
})
