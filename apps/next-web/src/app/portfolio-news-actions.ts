"use server"

import { revalidatePath } from "next/cache"
import { markNewsSeen, publishNews } from "@workspace/db/portfolio-news"
import { currentTrainer, requireTrainer } from "@/lib/session"
import { newsBodyMaxLength } from "@/lib/portfolio-news"
import { uuidPattern } from "@/lib/uuid"

export type NewsFormState = { published: boolean; message: string } | null

export async function publishPortfolioNews(
  _previous: NewsFormState,
  form: FormData
): Promise<NewsFormState> {
  const trainer = await requireTrainer("/my-portfolio")
  const value = form.get("news")
  const body = typeof value === "string" ? value.trim() : ""
  if (!body || body.length > newsBodyMaxLength || body.includes("\0"))
    return {
      published: false,
      message: `Describe la novedad en 1 a ${newsBodyMaxLength} caracteres.`,
    }
  const result = await publishNews(trainer.id, body)
  if (result !== "published")
    return {
      published: false,
      message:
        result === "closed"
          ? "La competencia ha cerrado."
          : "Inscribe tu porfolio antes de anunciar novedades.",
    }
  revalidatePath("/my-portfolio")
  return {
    published: true,
    message:
      "Novedad publicada. Tus compañeros la verán en el listado hasta que abran tu porfolio.",
  }
}

// Without `newsId`, marks whatever note the owner has now.
export async function markPortfolioNewsSeen(ownerId: string, newsId?: string) {
  const trainer = await currentTrainer()
  if (
    trainer &&
    uuidPattern.test(ownerId) &&
    (newsId === undefined || uuidPattern.test(newsId))
  )
    await markNewsSeen(trainer.id, ownerId.toLowerCase(), newsId?.toLowerCase())
}
