import { randomUUID } from "node:crypto"
import Link from "next/link"
import { listPortfolios } from "@workspace/db/league"
import { ArenaPage, LoginPrompt } from "@/components/arena-page"
import { FeedbackForm } from "@/components/feedback-form"
import { currentTrainer } from "@/lib/session"

export const metadata = { title: "Dar feedback" }

export default async function FeedbackPage() {
  const trainer = await currentTrainer()
  const entries = trainer
    ? (await listPortfolios()).filter((entry) => entry.id !== trainer.id)
    : []
  const submissionId = randomUUID()
  return (
    <ArenaPage
      theme="shadow"
      title="Dar feedback"
      intro="Cuéntale a un compañero qué te gustó de su porfolio o qué podría mejorar."
    >
      {trainer ? (
        <section className="league-panel">
          <h2>Escribir un comentario</h2>
          {entries.length ? (
            <FeedbackForm entries={entries} submissionId={submissionId} />
          ) : (
            <p>
              Podrás escribir un comentario cuando otra persona inscriba su
              porfolio.{" "}
              <Link className="inline-link" href="/mi-porfolio">
                Ir a Mi porfolio →
              </Link>
            </p>
          )}
        </section>
      ) : (
        <LoginPrompt>
          Entra con tu alias para comentar los porfolios de la liga.
        </LoginPrompt>
      )}
    </ArenaPage>
  )
}
