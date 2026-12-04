import "server-only"
import { cache } from "react"
import { redirect } from "next/navigation"
import { AuthError } from "next-auth"
import { auth, isAuthConfigured, signIn } from "@/auth"
import { accessPath, returnPath } from "@/lib/auth-routes"

export const currentTrainer = cache(async () => {
  if (!isAuthConfigured()) return null
  const session = await auth()
  const user = session?.user
  return user?.id && user.name ? { id: user.id, name: user.name } : null
})

export async function requireTrainer(destination: string) {
  const trainer = await currentTrainer()
  if (!trainer) redirect(accessPath(destination))
  return trainer
}

export async function startSignIn(destination?: string | null) {
  if (!isAuthConfigured()) redirect("/?error=signin")
  const redirectTo = returnPath(destination)
  if (await currentTrainer()) redirect(redirectTo)

  let authorizationUrl: string
  try {
    authorizationUrl = await signIn("keycloak", { redirectTo, redirect: false })
  } catch (error) {
    if (error instanceof AuthError) redirect("/?error=signin")
    throw error
  }
  redirect(authorizationUrl)
}
