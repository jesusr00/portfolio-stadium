import { randomUUID } from "node:crypto"
import Link from "next/link"
import { listPortfolios } from "@workspace/db/league"
import { ArenaPage } from "@/components/arena-page"
import { FeedbackForm } from "@/components/feedback-form"
import { requireTrainer } from "@/lib/session"

export const metadata = { title: "Dar feedback" }

export default async function FeedbackPage() {
  const trainer = await requireTrainer("/feedback")
  const entries = (await listPortfolios()).filter(
    (entry) => entry.id !== trainer.id
  )
  const submissionId = randomUUID()
  return (
    <ArenaPage
      theme="shadow"
      title="Dar feedback"
      intro="Cuéntale a un compañero qué te gustó de su porfolio o qué podría mejorar."
    >
      <section className="league-panel">
        <h2>Escribir un comentario</h2>
        {entries.length ? (
          <FeedbackForm entries={entries} submissionId={submissionId} />
        ) : (
          <p>
            Podrás escribir un comentario cuando otra persona inscriba su
            porfolio.{" "}
            <Link className="inline-link" href="/my-portfolio">
              Ir a Mi porfolio →
            </Link>
          </p>
        )}
      </section>
    </ArenaPage>
  )
}
