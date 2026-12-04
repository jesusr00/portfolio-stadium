import { randomUUID } from "node:crypto"
import Link from "next/link"
import { listPortfolios, isClosed, sentFeedback } from "@workspace/db/league"
import { ArenaPage } from "@/components/arena-page"
import { FeedbackForm, SentCommentEditor } from "@/components/feedback-form"
import { requireTrainer } from "@/lib/session"

export const metadata = { title: "Dar feedback" }

export default async function FeedbackPage({
  searchParams,
}: PageProps<"/feedback">) {
  const trainer = await requireTrainer("/feedback")
  const [closed, sent, query] = await Promise.all([
    isClosed(),
    sentFeedback(trainer.id),
    searchParams,
  ])
  const entries = (await listPortfolios()).filter(
    (entry) => entry.id !== trainer.id
  )
  const submissionId = randomUUID()
  return (
    <ArenaPage
      theme="shadow"
      title="Dar feedback"
      intro={
        closed
          ? "Consulta los comentarios que enviaste durante la competencia."
          : "Cuéntale a un compañero qué te gustó de su porfolio o qué podría mejorar."
      }
    >
      <div className="league-columns">
        <section className="league-panel">
          <h2>{closed ? "Comentarios cerrados" : "Escribir un comentario"}</h2>
          {closed ? (
            <p>La competencia ha cerrado.</p>
          ) : entries.length ? (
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
        <section className="league-panel editor sent-comments" id="enviados">
          <h2>Mis comentarios enviados</h2>
          {query.error && (
            <p role="alert">
              {query.error === "closed"
                ? "La competencia ha cerrado."
                : "Revisa el comentario e inténtalo de nuevo."}
            </p>
          )}
          {query.guardado && <p role="status">Comentario actualizado.</p>}
          {!sent.length && <p>Todavía no has enviado comentarios.</p>}
          {sent.map((item) =>
            closed ? (
              <div className="sent-comment" key={item.submissionId}>
                <strong>Para {item.recipient}</strong>
                <p>{item.comment}</p>
              </div>
            ) : (
              <SentCommentEditor key={item.submissionId} item={item} />
            )
          )}
        </section>
      </div>
    </ArenaPage>
  )
}
