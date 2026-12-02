"use server"

import { randomUUID } from "node:crypto"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { addFeedback, putBallot, putPortfolio } from "@workspace/db/league"
import {
  closeSession,
  openSession,
  requireTrainer,
  returnPath,
} from "@/lib/session"

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function login(form: FormData) {
  const value = form.get("alias")
  const name = typeof value === "string" ? value.normalize("NFKC").trim() : ""
  const destination = returnPath(form.get("volver"))
  if (!name || name.length > 120 || name.includes("\0")) {
    redirect("/acceso?error=alias&volver=" + encodeURIComponent(destination))
  }
  await openSession(name)
  redirect(destination)
}

export async function logout() {
  await closeSession()
  redirect("/")
}

export async function savePortfolio(form: FormData) {
  const trainer = await requireTrainer("/mi-porfolio")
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
    redirect("/mi-porfolio?error=url")
  }
  await putPortfolio(trainer.id, url.href)
  revalidatePath("/feedback")
  revalidatePath("/votacion")
  redirect("/mi-porfolio?guardado=1")
}

export async function saveBallot(form: FormData) {
  const trainer = await requireTrainer("/votacion")
  const choices = [form.get("first"), form.get("second"), form.get("third")]
  if (!choices.every((v) => typeof v === "string" && uuid.test(v)))
    redirect("/votacion?error=papeleta")
  const [first, second, third] = choices as string[]
  if (
    !(await putBallot(trainer.id, [
      first.toLowerCase(),
      second.toLowerCase(),
      third.toLowerCase(),
    ]))
  ) {
    redirect("/votacion?error=papeleta")
  }
  revalidatePath("/votacion")
  redirect("/votacion?guardado=1")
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
  revalidatePath("/mi-porfolio")
  return { submissionId: randomUUID(), sent: true, error: "" }
}
