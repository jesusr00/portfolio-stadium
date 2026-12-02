import "server-only"
import { createHash, randomBytes } from "node:crypto"
import { cache } from "react"
import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import { endSession, findTrainer, startSession } from "@workspace/db/league"

const cookieName = "stadium_session"
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex")

export const currentTrainer = cache(async () => {
  const token = (await cookies()).get(cookieName)?.value
  return token ? findTrainer(digest(token)) : null
})

export async function requireTrainer(destination: string) {
  const trainer = await currentTrainer()
  if (!trainer) {
    redirect(
      destination === "/mi-porfolio"
        ? "/acceso"
        : "/acceso?volver=" + encodeURIComponent(destination)
    )
  }
  return trainer
}

export async function openSession(name: string) {
  const token = randomBytes(32).toString("base64url")
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  await startSession(name, digest(token), expires)
  const requestHeaders = await headers()
  const secure =
    requestHeaders.get("x-forwarded-proto")?.split(",")[0].trim() === "https" ||
    requestHeaders.get("origin")?.startsWith("https://") === true
  const jar = await cookies()
  jar.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    expires,
    path: "/",
  })
}

export async function closeSession() {
  const jar = await cookies()
  const token = jar.get(cookieName)?.value
  if (token) await endSession(digest(token))
  jar.delete(cookieName)
}

export function returnPath(value: unknown) {
  if (value === "/puntos") return "/feedback"
  return value === "/votacion" || value === "/feedback" ? value : "/mi-porfolio"
}
