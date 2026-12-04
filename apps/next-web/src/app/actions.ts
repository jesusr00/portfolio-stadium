"use server"

import { randomUUID } from "node:crypto"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { addFeedback, putBallot, putPortfolio } from "@workspace/db/league"
import { isAuthConfigured, signOut } from "@/auth"
import { requireTrainer, startSignIn } from "@/lib/session"

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function login() {
  await startSignIn()
}

export async function logout() {
  if (!isAuthConfigured()) redirect("/")
  await signOut({ redirectTo: "/" })
}

export async function savePortfolio(form: FormData) {
  const trainer = await requireTrainer("/my-portfolio")
  const value = form.get("url")
  let url: URL | undefined
  if (typeof value === "string" && value.length <= 2048) {
    try {
      url = new URL(value.trim())
    } catch {
      /* Show the field error below. */
    }
  }
  if (
    !url ||
    !["http:", "https:"].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password
  ) {
    redirect("/my-portfolio?error=url")
  }
  await putPortfolio(trainer.id, url.href)
  revalidatePath("/feedback")
  revalidatePath("/vote")
  redirect("/my-portfolio?guardado=1")
}

export async function saveBallot(form: FormData) {
  const trainer = await requireTrainer("/vote")
  const choices = [form.get("first"), form.get("second"), form.get("third")]
  if (!choices.every((v) => typeof v === "string" && uuid.test(v)))
    redirect("/vote?error=papeleta")
  const [first, second, third] = choices as string[]
  if (
    !(await putBallot(trainer.id, [
      first.toLowerCase(),
      second.toLowerCase(),
      third.toLowerCase(),
    ]))
  ) {
    redirect("/vote?error=papeleta")
  }
  revalidatePath("/vote")
  redirect("/vote?guardado=1")
}

export async function sendFeedback(
  previous: { submissionId: string; sent: boolean; error: string },
  form: FormData
) {
  const trainer = await requireTrainer("/feedback")
  const recipient = form.get("recipient")
  const value = form.get("comment")
  const comment = typeof value === "string" ? value.trim() : ""
  const submissionId = previous.submissionId
  if (typeof submissionId !== "string" || !uuid.test(submissionId)) {
    return {
      submissionId: randomUUID(),
      sent: false,
      error: "Vuelve a enviar el comentario.",
    }
  }
  if (!comment || comment.length > 2000 || comment.includes("\0")) {
    return {
      submissionId,
      sent: false,
      error: "Escribe un comentario de entre 1 y 2000 caracteres.",
    }
  }
  if (
    typeof recipient !== "string" ||
    !uuid.test(recipient) ||
    !(await addFeedback(
      trainer.id,
      recipient.toLowerCase(),
      submissionId.toLowerCase(),
      comment
    ))
  ) {
    return {
      submissionId,
      sent: false,
      error: "Elige un porfolio inscrito de otra persona.",
    }
  }
  revalidatePath("/my-portfolio")
  return { submissionId: randomUUID(), sent: true, error: "" }
}
