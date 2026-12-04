import "server-only"
import { headers } from "next/headers"
import { cache } from "react"
import { redirect } from "next/navigation"
import { APIError } from "better-auth/api"
import { getSessionCookie } from "better-auth/cookies"
import { getAuth } from "@/auth"
import { accessPath, returnPath } from "@/lib/auth-routes"

export async function readTrainer(requestHeaders: Headers) {
  if (!getSessionCookie(requestHeaders)) return null
  const session = await getAuth()?.api.getSession({ headers: requestHeaders })
  const user = session?.user
  return user?.trainerId && user.name
    ? { id: user.trainerId, name: user.name }
    : null
}

export const currentTrainer = cache(async () => readTrainer(await headers()))

export async function requireTrainer(destination: string) {
  const trainer = await currentTrainer()
  if (!trainer) redirect(accessPath(destination))
  return trainer
}

export async function startSignIn(destination?: string | null) {
  const auth = getAuth()
  if (!auth) redirect("/?error=signin")
  const redirectTo = returnPath(destination)
  if (await currentTrainer()) redirect(redirectTo)

  let authorizationUrl: string | undefined
  try {
    const result = await auth.api.signInSocial({
      headers: await headers(),
      body: {
        provider: "keycloak",
        callbackURL: redirectTo,
        errorCallbackURL: "/?error=signin",
        disableRedirect: true,
      },
    })
    authorizationUrl = result.url
  } catch (error) {
    if (error instanceof APIError) redirect("/?error=signin")
    throw error
  }
  if (!authorizationUrl) redirect("/?error=signin")
  redirect(authorizationUrl)
}
