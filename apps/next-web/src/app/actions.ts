"use server"

import sharp from "sharp"
import { randomUUID } from "node:crypto"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import {
  addFeedback,
  closeCompetition,
  editFeedback,
  putPortfolio,
  ratePortfolio,
  standings,
  myRatings,
} from "@workspace/db/league"
import { getAuth } from "@/auth"
import { requireTrainer, startSignIn } from "@/lib/session"

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function login() {
  await startSignIn()
}

export async function logout() {
  await getAuth()?.api.signOut({ headers: await headers() })
  redirect("/")
}

type PortfolioError = { field: "url" | "preview"; message: string } | null

export async function savePortfolio(
  _previous: PortfolioError,
  form: FormData
): Promise<PortfolioError> {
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
    return {
      field: "url",
      message: "Introduce un enlace http:// o https:// sin credenciales.",
    }
  }
  const file = form.get("preview")
  let preview: Buffer | undefined
  if (file instanceof File && file.size) {
    if (file.size > 5 * 1024 * 1024)
      return {
        field: "preview",
        message:
          "Elige una imagen JPG, PNG o WebP de hasta 5 MB y 32 megapíxeles.",
      }
    try {
      const image = sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 32_000_000,
      })
      const { format } = await image.metadata()
      if (!["png", "jpeg", "webp"].includes(format))
        throw new Error("Unsupported image")
      preview = await image
        .rotate()
        .resize({
          width: 960,
          height: 640,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 80 })
        .toBuffer()
    } catch {
      return {
        field: "preview",
        message:
          "Elige una imagen JPG, PNG o WebP de hasta 5 MB y 32 megapíxeles.",
      }
    }
  }
  if (
    (await putPortfolio(trainer.id, trainer.name, url.href, preview)) ===
    "closed"
  )
    redirect("/my-portfolio?error=closed")
  revalidatePath("/feedback")
  revalidatePath("/vote")
  redirect("/my-portfolio?guardado=1")
}

async function writeRating(
  voterId: string,
  form: FormData,
  condition?: "unrated"
) {
  const id = form.get("recipient")
  const value = form.get("stars")
  const valid =
    typeof id === "string" &&
    uuid.test(id) &&
    typeof value === "string" &&
    /^(remove|[1-5])$/.test(value)
  return valid
    ? ratePortfolio(
        voterId,
        id.toLowerCase(),
        value === "remove" ? null : Number(value),
        condition
      )
    : "invalid"
}

export async function evaluatePending(form: FormData) {
  const trainer = await requireTrainer("/my-portfolio")
  const result = await writeRating(trainer.id, form, "unrated")
  revalidatePath("/my-portfolio")
  return result
}

export async function saveRating(form: FormData) {
  const trainer = await requireTrainer("/vote")
  const result = await writeRating(trainer.id, form)
  if (result === "saved") revalidatePath("/my-portfolio")
  const [snapshot, ratings] = await Promise.all([
    standings(),
    myRatings(trainer.id),
  ])
  return { result, snapshot, ratings }
}

export async function finishCompetition(form: FormData) {
  const trainer = await requireTrainer("/my-portfolio")
  if (form.get("confirmed") !== "yes" || !(await closeCompetition(trainer.id)))
    redirect("/")
  revalidatePath("/", "layout")
  redirect("/")
}

export async function updateComment(
  _previous: { saved: boolean; message: string } | null,
  form: FormData
) {
  const trainer = await requireTrainer("/feedback")
  const id = form.get("id")
  const value = form.get("comment")
  const comment = typeof value === "string" ? value.trim() : ""
  if (
    typeof id !== "string" ||
    !uuid.test(id) ||
    !comment ||
    comment.length > 2000 ||
    comment.includes("\0")
  )
    return {
      saved: false,
      message: "Revisa el comentario. Debe tener entre 1 y 2000 caracteres.",
    }
  const result = await editFeedback(trainer.id, id, comment)
  if (result !== true) {
    return {
      saved: false,
      message:
        result === "closed"
          ? "La competencia ha cerrado."
          : "No se pudo actualizar el comentario.",
    }
  }
  revalidatePath("/feedback")
  revalidatePath("/my-portfolio")
  return { saved: true, message: "Comentario actualizado." }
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
  const result =
    typeof recipient === "string" &&
    uuid.test(recipient) &&
    (await addFeedback(
      trainer.id,
      recipient.toLowerCase(),
      submissionId.toLowerCase(),
      comment
    ))
  if (result !== true) {
    return {
      submissionId,
      sent: false,
      error:
        result === "closed"
          ? "La competencia ha cerrado."
          : "Elige un porfolio de otra persona.",
    }
  }
  revalidatePath("/feedback")
  revalidatePath("/my-portfolio")
  return { submissionId: randomUUID(), sent: true, error: "" }
}
